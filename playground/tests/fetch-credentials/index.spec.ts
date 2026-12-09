import { readFileSync } from "node:fs";
import process from "node:process";
import { expect, test } from "@playwright/test";

const attributes = new Map([
  ["fetch-credentials-omitted", null],
  ["fetch-credentials-omit", "omit"],
  ["fetch-credentials-same-origin", "same-origin"],
  ["fetch-credentials-include", "include"],
]);

const attribute = attributes.get(process.env.PLAYGROUND_SCENARIO ?? "");
if (attribute === undefined) {
  throw new Error("Run this test with a fetch-credentials scenario");
}

const scriptUrl = "https://cloud.umami.is/script.js";
const tracker = readFileSync(new URL("./tracker/script.js", import.meta.url));

test("the real tracker sends collection requests with the configured credentials", async ({ page }) => {
  await page.route(scriptUrl, route => route.fulfill({
    body: tracker,
    contentType: "application/javascript",
  }));
  await page.route("**/api/send", route => route.fulfill({ json: {} }));

  await page.goto("/");

  const script = page.locator("script[data-website-id]");
  await expect(script).toHaveAttribute("src", scriptUrl);
  if (attribute === null) {
    await expect(script).not.toHaveAttribute("data-fetch-credentials");
  }
  else {
    await expect(script).toHaveAttribute("data-fetch-credentials", attribute);
  }

  await page.waitForFunction(() => "umami" in window);

  const eventName = "fetch-credentials-test";
  const [request, credentials] = await Promise.all([
    page.waitForRequest(request => request.method() === "POST"
      && new URL(request.url()).pathname === "/api/send"
      && request.postDataJSON()?.payload?.name === eventName),
    page.evaluate(async (name) => {
      const { umami } = window as Window & { umami?: { track: (name: string) => Promise<void> } };
      if (!umami) {
        throw new Error("Umami tracker did not load");
      }

      const originalFetch = window.fetch;
      let observed: RequestCredentials | undefined;
      window.fetch = (input, init) => {
        // Observe the real tracker's Fetch options without changing its request.
        if (typeof input === "string" && new URL(input).pathname === "/api/send") {
          observed = new Request(input, init).credentials;
        }
        return originalFetch(input, init);
      };
      try {
        await umami.track(name);
        return observed;
      }
      finally {
        window.fetch = originalFetch;
      }
    }, eventName),
  ]);

  expect(credentials).toBe(attribute ?? "omit");
  expect(request.postDataJSON()).toMatchObject({
    type: "event",
    payload: { name: eventName, website: "94db1cb1-74f4-4a40-ad6c-962362670409" },
  });
});
