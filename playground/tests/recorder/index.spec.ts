import process from "node:process";
import { expect, test, type Route } from "@playwright/test";
import { session, startCollector, website } from "./collector";

// The playground config points both local origins at fixed ports.
test.describe.configure({ mode: "default" });

const assets = "http://127.0.0.1:4322/umami";
const override = process.env.PLAYGROUND_SCENARIO === "recorder-host";
const collectorUrl = override ? "http://127.0.0.1:4323/collect" : assets;
const configUrl = `${collectorUrl}/api/websites/${website}/recorder`;
async function rewriteBootstrap(route: Route, rewrite: (script: string) => string) {
  const response = await route.fetch();
  const html = await response.text();
  const body = html.replace(/(<script\b[^>]*>)([\s\S]*?)(<\/script\b[^>]*>)/gi, (tag, open: string, script: string, close: string) => script.includes(`${assets}/tracker.js`) ? `${open}${rewrite(script)}${close}` : tag);
  expect(body).not.toBe(html);
  await route.fulfill({ response, body });
}

const modes = [
  { name: "Replays and Heatmaps", replay: true, heatmap: true },
  ...override
    ? []
    : [
        { name: "Replays only", replay: true, heatmap: false },
        { name: "Heatmaps only", replay: false, heatmap: true },
      ],
];

for (const { name, replay, heatmap } of modes) {
  test(`${name} upload through ${override ? "hostUrl" : "endpointUrl"}`, async ({ page, context, baseURL }) => {
    const collector = await startCollector(replay, heatmap);
    try {
      await context.addCookies([{ name: "proxy", value: "test", url: collectorUrl }]);
      await page.addInitScript(() => {
        const fetch = window.fetch;
        window.fetch = (input, init) => {
          if (typeof input === "string" && input.endsWith("/recorder")) {
            document.documentElement.dataset.trackerReady = String(typeof Reflect.get(window, "umami")?.getSession === "function");
          }
          return fetch(input, init);
        };
      });
      await page.clock.install();
      if (override) {
        // Enter the tracked section through ClientRouter from a page without Umami.
        // Chromium treats Playwright's synthetic document as outside the loopback address space.
        await context.grantPermissions(["local-network-access"], { origin: baseURL });
        await page.route("**/next", route => rewriteBootstrap(route, () => ""), { times: 1 });
        await page.goto("/next");
        await page.getByRole("link", { name: "Home page" }).click();
      }
      else {
        await page.goto("/");
      }
      const tracker = page.locator(`script[src="${assets}/tracker.js"]`);
      const recorder = page.locator(`script[src="${assets}/recorder.js"]`);
      for (const script of [tracker, recorder]) {
        await expect(script).toHaveAttribute("data-website-id", website);
        if (override) await expect(script).toHaveAttribute("data-host-url", collectorUrl);
        else await expect(script).not.toHaveAttribute("data-host-url");
        await expect(script).not.toHaveAttribute("data-astro-rerun");
      }
      await expect(recorder).not.toHaveAttribute("data-fetch-credentials");
      await expect.poll(() => collector.pageviews).toEqual([`${baseURL}/`]);
      await expect(page.locator("html")).toHaveAttribute("data-tracker-ready", "true");

      const button = page.getByRole("button", { name: "Record click" });
      if (!override && replay && heatmap) {
        // Hold the first pageview past a replay flush, inside the session wait window.
        await button.click();
        await page.clock.runFor(2_200);
        expect(collector.uploads).toEqual([]);
      }
      collector.releaseSession();
      await page.waitForFunction(cache => Reflect.get(window, "umami")?.getSession()?.cache === cache, session.cache);
      await page.clock.runFor(150);
      await button.click();
      await page.clock.runFor(5_100);

      const types = [...replay ? ["record"] : [], ...heatmap ? ["heatmap"] : []];
      await expect.poll(() => [...new Set(collector.uploads.map(upload => upload.type))].sort()).toEqual(types.sort());
      for (const { payload } of collector.uploads) expect(payload.website).toBe(website);
      if (replay) {
        expect(collector.uploads.filter(upload => upload.type === "record").flatMap(upload => upload.payload.events))
          .toEqual(expect.arrayContaining([expect.objectContaining({ type: 2 })])); // rrweb full snapshot
      }
      if (heatmap) {
        const clicks = collector.uploads.filter(upload => upload.type === "heatmap")
          .flatMap(upload => upload.payload.events).filter(event => event.type === "click");
        expect(clicks).toEqual([expect.objectContaining({ url: `${baseURL}/`, pageX: expect.any(Number) })]);
      }

      if (!override && replay && heatmap) {
        const historyHandler = await page.evaluateHandle(() => history.pushState);
        // Make Astro execute the incoming inline bootstrap again after swapping the head.
        await page.route("**/next", route => rewriteBootstrap(route, script => `${script}\n/* next */`), { times: 1 });
        await page.getByRole("link", { name: "Next page" }).click();
        await expect(page.getByRole("heading", { name: "Next" })).toBeVisible();
        await page.clock.runFor(350);
        await expect.poll(() => collector.pageviews).toEqual([`${baseURL}/`, `${baseURL}/next`]);
        await page.goBack();
        await expect(page.getByRole("heading", { name: "Home" })).toBeVisible();
        await page.clock.runFor(350);
        await expect.poll(() => collector.pageviews).toEqual([`${baseURL}/`, `${baseURL}/next`, `${baseURL}/`]);
        await page.goForward();
        await expect(page.getByRole("heading", { name: "Next" })).toBeVisible();
        await page.clock.runFor(350);
        await expect.poll(() => collector.pageviews).toEqual([`${baseURL}/`, `${baseURL}/next`, `${baseURL}/`, `${baseURL}/next`]);
        expect(await historyHandler.evaluate(original => original === history.pushState)).toBe(true);
      }

      const { requests } = collector;
      expect(requests.filter(req => req.url.endsWith(".js")).map(req => req.url).sort()).toEqual([
        `${assets}/recorder.js`,
        `${assets}/tracker.js`,
      ]);
      expect(requests.filter(req => req.url.includes("/api/websites/"))).toEqual([
        { url: configUrl, cache: undefined, cookie: undefined },
      ]);
      for (const req of requests.filter(req => req.url.endsWith("/api/record"))) {
        expect(req).toEqual({ url: `${collectorUrl}/api/record`, cache: session.cache, cookie: undefined });
      }
      for (const req of requests.filter(req => req.url.endsWith("/api/send"))) {
        expect(req.url).toBe(`${collectorUrl}/api/send`);
        expect(req.cookie).toBe(override ? "proxy=test" : undefined);
      }
    }
    finally {
      await collector.close();
    }
  });
}

if (!override) {
  test("no recorder uploads without a tracker session", async ({ page }) => {
    const collector = await startCollector(true, true);
    try {
      await page.clock.install();
      const config = page.waitForResponse(configUrl);
      await page.goto("/");
      await expect.poll(() => collector.pageviews.length).toBe(1);
      await (await config).finished();
      await page.getByRole("button", { name: "Record click" }).click();
      await page.clock.runFor(11_000);
      expect(collector.uploads).toEqual([]);
    }
    finally {
      await collector.close();
    }
  });
}
