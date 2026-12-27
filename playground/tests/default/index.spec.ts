import { expect, test } from "@playwright/test";
import umami from "@yeskunall/astro-umami";

// NOTE: All tests query using the `website-id` data attribute because this is
// the only required property as per the docs. In other words, if the script
// exists on the page, then it should be safe to query based on this selector.

// The scenario configures `tag` with a value that breaks naive interpolation
// into the inline script: a quote, a backslash, a newline, and a `</script>`
// sequence that would otherwise end the script block.
const tag = "spring \"sale\" from C:\\temp\n</script><script>window.umamiBrokeOut = true</script>";

async function getScript(
  options: Parameters<typeof umami>[0],
  command: "dev" | "build" = "build",
  onWarn: (message: string) => void = () => {},
) {
  let script = "";
  const integration = umami(options);

  await integration.hooks["astro:config:setup"]!({
    command,
    injectScript: (_stage: string, content: string) => {
      script = content;
    },
    logger: { error: () => {}, warn: onWarn },
  } as never);

  return script;
}

test("tracker boolean attributes omit defaults and warn about malformed options", async ({ page }) => {
  await page.route("https://cloud.umami.is/script.js", route => route.fulfill({
    contentType: "application/javascript",
    body: "",
  }));

  for (const [options, invalidOptions] of [
    [{}, []],
    [{ autotrack: true, autoPageview: true, doNotTrack: false, errors: false, excludeHash: false, excludeSearch: false, performance: false }, []],
    [{ autotrack: 0, autoPageview: null, doNotTrack: "true", errors: "true", excludeHash: 1, excludeSearch: "false", performance: "true" }, ["autotrack", "autoPageview", "doNotTrack", "errors", "excludeHash", "excludeSearch", "performance"]],
  ] as const) {
    const warnings: string[] = [];
    const script = await getScript({ id: "test", ...options } as Parameters<typeof umami>[0], "build", (message) => {
      warnings.push(message);
    });
    expect(warnings).toHaveLength(invalidOptions.length);
    for (const option of invalidOptions) {
      expect(warnings).toEqual(expect.arrayContaining([expect.stringContaining(`Invalid \`${option}\` option. Expected a boolean.`)]));
    }
    await page.setContent(`<head><script>${script}</script></head>`);

    const tracker = page.locator("script[data-website-id='test']");
    await expect(tracker).toHaveCount(1);
    for (const attribute of [
      "data-auto-track",
      "data-auto-pageview",
      "data-do-not-track",
      "data-errors",
      "data-exclude-hash",
      "data-exclude-search",
      "data-performance",
    ]) {
      expect(await tracker.getAttribute(attribute), attribute).toBeNull();
    }
  }
});

test("default development leaves same-origin production tracking available", async ({ page }) => {
  const url = "http://localhost:4321/tracking-mode";
  const options = { id: "test", errors: true };
  const development = await getScript(options, "dev");
  const production = await getScript(options);
  await page.route("https://cloud.umami.is/script.js", route => route.fulfill({
    contentType: "application/javascript",
    body: "document.documentElement.dataset.disabledAtTrackerExecution = String(localStorage.getItem(\"umami.disabled\"));",
  }));
  await page.route(url, route => route.fulfill({
    contentType: "text/html",
    body: `<!doctype html><head><script>${development}</script></head>`,
  }), { times: 1 });
  await page.goto(url);

  await expect(page.locator("script[data-website-id]")).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem("umami.disabled"))).toBeNull();

  await page.route(url, route => route.fulfill({
    contentType: "text/html",
    body: `<!doctype html><head><script>${production}</script></head>`,
  }));
  await page.reload();

  await expect(page.locator("script[data-errors=true]")).toHaveCount(1);
  await expect(page.locator("html")).toHaveAttribute("data-disabled-at-tracker-execution", "null");

  await page.evaluate(() => localStorage.setItem("umami.disabled", "1"));
  await page.reload();

  await expect(page.locator("html")).toHaveAttribute("data-disabled-at-tracker-execution", "1");
});

test("`autotrack` disabled", async ({ page }) => {
  await page.goto("/");

  const src = await page.evaluate(
    async () => {
      const autotrack = document
        .querySelector<HTMLScriptElement>(("script[data-website-id]"))
        ?.attributes
        .getNamedItem("data-auto-track")
        ?.textContent;

      return autotrack;
    },
  );

  expect(src).toBe("false");
});

test("`beforeSendHandler` is valid", async ({ page }) => {
  await page.goto("/");

  const src = await page.evaluate(
    async () => {
      const beforeSendHandler = document
        .querySelector<HTMLScriptElement>(("script[data-website-id]"))
        ?.attributes
        .getNamedItem("data-before-send")
        ?.textContent;

      return beforeSendHandler;
    },
  );

  expect(src).toBe("beforeSendHandler");
});

test("`doNotTrack` enabled", async ({ page }) => {
  await page.goto("/");

  const src = await page.evaluate(
    async () => {
      const dnt = document
        .querySelector<HTMLScriptElement>(("script[data-website-id]"))
        ?.attributes
        .getNamedItem("data-do-not-track")
        ?.textContent;

      return dnt;
    },
  );

  expect(src).toBe("true");
});

test("`excludeHash` enabled", async ({ page }) => {
  await page.goto("/");

  const src = await page.evaluate(
    async () => {
      const excludeHash = document
        .querySelector<HTMLScriptElement>(("script[data-website-id]"))
        ?.attributes
        .getNamedItem("data-exclude-hash")
        ?.textContent;

      return excludeHash;
    },
  );

  expect(src).toBe("true");
});

test("`excludeSearch` enabled", async ({ page }) => {
  await page.goto("/");

  const src = await page.evaluate(
    async () => {
      const excludeSearch = document
        .querySelector<HTMLScriptElement>(("script[data-website-id]"))
        ?.attributes
        .getNamedItem("data-exclude-search")
        ?.textContent;

      return excludeSearch;
    },
  );

  expect(src).toBe("true");
});

test("`environment` preserves special characters without escaping the inline script", async ({ page }) => {
  await page.goto("/");

  await expect(page.locator("script[data-website-id]")).toHaveAttribute(
    "data-environment",
    "staging \"preview\"\\\n</script><script>window.environmentBrokeOut = true</script>",
  );
  expect(await page.evaluate(() => "environmentBrokeOut" in window)).toBe(false);
});

test("an explicitly empty `environment` is emitted", async ({ page }) => {
  const script = await getScript({ id: "test", environment: "" });

  await page.route("https://cloud.umami.is/script.js", route => route.fulfill({
    contentType: "application/javascript",
    body: "",
  }));
  await page.setContent(`<head><script>${script}</script></head>`);
  await expect(page.locator("script[data-website-id]")).toHaveAttribute("data-environment", "");
});

test("`fetchCredentials` sets the tracker attribute", async ({ page }) => {
  await page.goto("/");

  await expect(page.locator("script[data-website-id]")).toHaveAttribute("data-fetch-credentials", "include");
});

test("`src` matches", async ({ page }) => {
  await page.goto("/");

  const src = await page.evaluate(
    async () => {
      const src = document
        .querySelector<HTMLScriptElement>(("script[data-website-id]"))
        ?.attributes
        .getNamedItem("src")
        ?.textContent;

      return src;
    },
  );

  expect(src).toBe("https://cloud.umami.is/script.js");
});

test("`trackerScriptName` is escaped in the `src` URL", async () => {
  const script = await getScript({
    id: "94db1cb1-74f4-4a40-ad6c-962362670409",
    trackerScriptName: "tracker\".js",
  });

  expect(() => new Function(script)).not.toThrow();
  expect(script).toContain(`script.setAttribute("src", "https://cloud.umami.is/tracker\\".js");`);
});

test("`id` matches", async ({ page }) => {
  await page.goto("/");

  const id = await page.evaluate(
    async () => {
      const id = document
        .querySelector<HTMLScriptElement>(("script[data-website-id]"))
        ?.attributes
        .getNamedItem("data-website-id")
        ?.textContent;

      return id;
    },
  );

  expect(id).toBe("94db1cb1-74f4-4a40-ad6c-962362670409");
});

test("missing `id` fails the build", async () => {
  await expect(getScript({} as never)).rejects.toThrow(/`id` option is required/);
});

test("empty or non-string `id` fails the build", async () => {
  for (const id of ["", "   ", 123]) {
    await expect(getScript({ id } as never)).rejects.toThrow(/`id` option is required/);
  }
});

test("missing `id` throws in the browser in development", async () => {
  const script = await getScript({} as never, "dev");

  expect(script).toContain("throw new Error");
  expect(script).not.toContain("data-website-id");
});

test("`domains` match", async ({ page }) => {
  await page.goto("/");

  const domains = await page.evaluate(
    async () => {
      const domains = document
        .querySelector<HTMLScriptElement>(("script[data-website-id]"))
        ?.attributes
        .getNamedItem("data-domains")
        ?.textContent;

      return domains;
    },
  );

  expect(domains).toBe("example.com,com.example");
});

test("`hostUrl` matches", async ({ page }) => {
  await page.goto("/");

  const hostUrl = await page.evaluate(
    async () => {
      const hostUrl = document
        .querySelector<HTMLScriptElement>(("script[data-website-id]"))
        ?.attributes
        .getNamedItem("data-host-url")
        ?.textContent;

      return hostUrl;
    },
  );

  expect(hostUrl).toBe("https://analytics.eu.umami.is");
});

test("`performance` enabled", async ({ page }) => {
  await page.goto("/");

  const performance = await page.evaluate(
    async () => {
      const performance = document
        .querySelector<HTMLScriptElement>(("script[data-website-id]"))
        ?.attributes
        .getNamedItem("data-performance")
        ?.textContent;

      return performance;
    },
  );

  expect(performance).toBe("true");
});

test("`release` preserves special characters in the tracker attribute", async ({ page }) => {
  await page.goto("/");

  await expect(page.locator("script[data-website-id]")).toHaveAttribute(
    "data-release",
    "web@1.4.2 \"preview\"\\branch\n</script>",
  );
});

test("`salt` matches", async ({ page }) => {
  await page.goto("/");

  // The playground salt contains a quote, a backslash, and `</script>`, so this
  // also fails if the injected script stops escaping the value.
  const salt = await page.evaluate(
    async () => {
      const salt = document
        .querySelector<HTMLScriptElement>(("script[data-website-id]"))
        ?.attributes
        .getNamedItem("data-salt")
        ?.textContent;

      return salt;
    },
  );

  expect(salt).toBe("2026-10-30\"\\</script>");
});

test("`saltRotation` matches", async ({ page }) => {
  await page.goto("/");

  const saltRotation = await page.evaluate(
    async () => {
      const saltRotation = document
        .querySelector<HTMLScriptElement>(("script[data-website-id]"))
        ?.attributes
        .getNamedItem("data-salt-rotation")
        ?.textContent;

      return saltRotation;
    },
  );

  expect(saltRotation).toBe("daily");
});

test("`salt` alone omits `data-salt-rotation`", async () => {
  const script = await getScript({ id: "94db1cb1-74f4-4a40-ad6c-962362670409", salt: "2026-10-30" });

  expect(script).toContain("\"data-salt\"");
  expect(script).not.toContain("data-salt-rotation");
});

test("`saltRotation` alone omits `data-salt`", async () => {
  const script = await getScript({ id: "94db1cb1-74f4-4a40-ad6c-962362670409", saltRotation: "weekly" });

  expect(script).toContain("\"data-salt-rotation\"");
  expect(script).not.toContain("\"data-salt\"");
});

test("invalid `saltRotation` fails the build", async () => {
  for (const saltRotation of ["yearly", "DAILY", 1]) {
    await expect(getScript({ id: "94db1cb1-74f4-4a40-ad6c-962362670409", saltRotation } as never))
      .rejects
      .toThrow(/`saltRotation` option/);
  }
});

test("invalid `saltRotation` throws in the browser in development", async () => {
  const script = await getScript(
    { id: "94db1cb1-74f4-4a40-ad6c-962362670409", saltRotation: "yearly" } as never,
    "dev",
  );

  expect(script).toContain("throw new Error");
  expect(script).toContain("Invalid `saltRotation` option");
  expect(script).not.toContain("data-salt-rotation");
});

test("invalid `saltRotation` cannot break out of the injected script", async () => {
  const script = await getScript(
    {
      id: "94db1cb1-74f4-4a40-ad6c-962362670409",
      saltRotation: "</script><script>window.umamiBrokeOut = true</script>",
    } as never,
    "dev",
  );

  expect(script).toContain("\\u003C/script>");
  expect(script).not.toContain("</script>");
});

test("`salt` with `saltRotation` warns that rotation is ignored", async () => {
  const warnings: string[] = [];

  await getScript(
    { id: "94db1cb1-74f4-4a40-ad6c-962362670409", salt: "2026-10-30", saltRotation: "daily" },
    "build",
    message => warnings.push(message),
  );

  expect(warnings).toHaveLength(1);
  expect(warnings[0]).toContain("`saltRotation` is ignored");
});

test("`saltRotation` without a non-empty `salt` does not warn", async () => {
  const warnings: string[] = [];
  const onWarn = (message: string) => warnings.push(message);

  await getScript({ id: "94db1cb1-74f4-4a40-ad6c-962362670409", salt: "2026-10-30" }, "build", onWarn);
  await getScript({ id: "94db1cb1-74f4-4a40-ad6c-962362670409", saltRotation: "daily" }, "build", onWarn);
  await getScript({ id: "94db1cb1-74f4-4a40-ad6c-962362670409", salt: "", saltRotation: "daily" }, "build", onWarn);

  expect(warnings).toHaveLength(0);
});

test("`tag` matches", async ({ page }) => {
  await page.goto("/");

  const attributes = await page.evaluate(() => {
    const script = document.querySelector<HTMLScriptElement>("script[data-website-id]");

    return {
      brokeOut: "umamiBrokeOut" in window,
      tag: script?.attributes.getNamedItem("data-tag")?.textContent,
    };
  });

  // The scenario sets a `tag` containing a quote, a backslash, a newline, and a
  // `</script>` payload, so this also fails if the injected script stops
  // escaping the value.
  expect(attributes.tag).toBe(tag);
  // A `</script>` payload that ended the inline script block would run this.
  expect(attributes.brokeOut).toBe(false);
});

test("`withPartytown` enabled", async ({ page }) => {
  await page.goto("/");

  const hostUrl = await page.evaluate(
    async () => {
      const hostUrl = document
        .querySelector<HTMLScriptElement>(("script[data-website-id]"))
        ?.attributes
        .getNamedItem("type")
        ?.textContent;

      return hostUrl;
    },
  );

  expect(hostUrl).toBe("text/partytown");
});

test("`errors` enables error tracking", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("script[data-website-id]")).toHaveAttribute("data-errors", "true");
});
