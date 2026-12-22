import { expect, test } from "@playwright/test";

test("`autoPageview` disabled", async ({ page }) => {
  const recorderRequests: string[] = [];
  page.on("request", (req) => {
    if (/\/recorder(?:\.js)?$/.test(req.url())) recorderRequests.push(req.url());
  });
  await page.route("https://cloud.umami.is/script.js", route => route.fulfill({
    contentType: "application/javascript",
    body: "",
  }));

  await page.goto("/");

  const attributes = await page.evaluate(() => {
    const script = document.querySelector<HTMLScriptElement>("script[data-website-id]");

    return {
      autoPageview: script?.attributes.getNamedItem("data-auto-pageview")?.textContent,
      autoTrack: script?.attributes.getNamedItem("data-auto-track")?.textContent,
      environment: script?.attributes.getNamedItem("data-environment")?.textContent,
      errors: script?.attributes.getNamedItem("data-errors")?.textContent,
      fetchCredentials: script?.attributes.getNamedItem("data-fetch-credentials")?.textContent,
      release: script?.attributes.getNamedItem("data-release")?.textContent,
      salt: script?.attributes.getNamedItem("data-salt")?.textContent,
      saltRotation: script?.attributes.getNamedItem("data-salt-rotation")?.textContent,
    };
  });

  expect(attributes.autoPageview).toBe("false");
  // The scenario sets only `autoPageview`, so the other attributes must stay absent.
  expect(attributes.autoTrack).toBeUndefined();
  expect(attributes.environment).toBeUndefined();
  expect(attributes.errors).toBeUndefined();
  expect(attributes.fetchCredentials).toBeUndefined();
  expect(attributes.release).toBeUndefined();
  expect(attributes.salt).toBeUndefined();
  expect(attributes.saltRotation).toBeUndefined();
  // This scenario opts into recorder but leaves development collection disabled.
  await expect(page.locator("script[data-website-id]")).toHaveCount(1);
  expect(recorderRequests).toEqual([]);
});
