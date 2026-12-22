import type { AstroIntegration, AstroIntegrationLogger } from "astro";

type OptionalExceptFor<T, K extends keyof T> = {
  [P in keyof T]: P extends K ? T[P] : T[P] | undefined;
} & Pick<T, K>;

type FetchCredentials = (typeof FETCH_CREDENTIALS_VALUES)[number];
type SaltRotation = (typeof SALT_ROTATION_VALUES)[number];

interface UmamiOptions {
  /**
   * By default, Umami initializes pageview tracking, click tracking, path change detection, and optional features like performance tracking. Set this to `false` only if you want to disable tracker initialization entirely and send data yourself using the [tracker functions](https://docs.umami.is/docs/tracker-functions).
   *
   * @default true
   * @see [https://docs.umami.is/docs/tracker-configuration#data-auto-track](https://docs.umami.is/docs/tracker-configuration#data-auto-track)
   */
  autotrack?: boolean;
  /**
   * Disable automatic pageview tracking while keeping the rest of the tracker initialized. Use this when you want to call `umami.track()` manually but still keep features like performance tracking enabled.
   *
   * @default true
   * @see [https://docs.umami.is/docs/tracker-configuration#data-auto-pageview](https://docs.umami.is/docs/tracker-configuration#data-auto-pageview)
   */
  autoPageview?: boolean;
  /**
   * Specify a [function](https://docs.umami.is/docs/tracker-configuration#data-before-send) that will be called before data is sent.
   */
  beforeSendHandler?: string;
  /**
   * If you want the tracker to only run on specific domains, add them to this list.
   *
   * @example ["mywebsite.com", "mywebsite2.com"]
   */
  domains?: string[];
  /**
   * Respect a visitor’s [Do Not Track](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/doNotTrack) browser setting.
   */
  doNotTrack?: boolean;
  /**
   *
   * Directory that serves the tracker and recorder scripts, with or without a trailing slash.
   *
   * @default https://cloud.umami.is
   * @example http://localhost:3000/umami
   */
  endpointUrl?: string;
  /**
   * Attach an environment to every captured error, so you can filter issues by environment.
   * Only used when `data-errors` is enabled.
   *
   * @defaultValue `production`
   * @remarks It has a 50-character limit
   * @see [https://docs.umami.is/docs/tracker-configuration#data-environment](https://docs.umami.is/docs/tracker-configuration#data-environment)
   */
  environment?: string;
  /**
   * Enable automatic capture of uncaught JavaScript exceptions and unhandled promise rejections from your visitors’ browsers. This is also required for errors reported with [`umami.captureException()`](https://docs.umami.is/docs/tracker-functions#errors).
   *
   * @default false
   * @see [https://docs.umami.is/docs/tracker-configuration#data-errors](https://docs.umami.is/docs/tracker-configuration#data-errors)
   * @see [Error tracking](https://docs.umami.is/docs/error-tracking)
   */
  errors?: boolean;
  /**
   * Set this if you don’t want to collect the hash value from the URL.
   */
  excludeHash?: boolean;
  /**
   * Set this if you don’t want to collect search parameters from the URL.
   */
  excludeSearch?: boolean;
  /**
   * Sets the [`credentials`](https://developer.mozilla.org/en-US/docs/Web/API/RequestInit#credentials) mode for the requests the tracker sends. The default is `omit`. Use `include` if a proxy in front of your Umami collection endpoint needs cookies.
   *
   * @remarks Error reports and recorder configuration and upload requests always use `omit` in Umami v3.5.1.
   *
   * @default omit
   * @see [https://docs.umami.is/docs/tracker-configuration#data-fetch-credentials](https://docs.umami.is/docs/tracker-configuration#data-fetch-credentials)
   */
  fetchCredentials?: FetchCredentials;
  /**
   * Override the collector for the tracker and recorder without changing where the scripts load. If omitted, each script uses its own default.
   */
  hostUrl?: string;
  /**
   * The unique ID of your [website](https://docs.umami.is/docs/add-a-website).
   */
  id: string;
  /**
   * Enable automatic collection of [Core Web Vitals](https://web.dev/articles/vitals) (LCP, INP, CLS, FCP, and TTFB) from your visitors’ browsers.
   *
   * @default false
   * @see [https://docs.umami.is/docs/performance](https://docs.umami.is/docs/performance)
   */
  performance?: boolean;
  /**
   * Attach a release or version to every captured error, so you can filter issues by release.
   * Only used when [`data-errors`](https://docs.umami.is/docs/tracker-configuration#data-errors) is enabled.
   *
   * @remarks It has a 100-character limit
   * @see [https://docs.umami.is/docs/tracker-configuration#data-release](https://docs.umami.is/docs/tracker-configuration#data-release)
   */
  release?: string;
  /**
   * A value mixed into the server’s session salt. Visitors with different salts get different session IDs, so changing the value starts new sessions. For example, a salt of `2026-10-30` that you change every day rotates sessions daily.
   *
   * The salt is only used when the server sets [`ENABLE_CLIENT_SALT`](https://docs.umami.is/docs/environment-variables#enable_client_salt). It adds to the server salt and never replaces it, so it can split sessions further but cannot merge them. When both `salt` and `saltRotation` are set, `salt` wins.
   *
   * @see [https://docs.umami.is/docs/tracker-configuration#data-salt](https://docs.umami.is/docs/tracker-configuration#data-salt)
   */
  salt?: string;
  /**
   * Generates the salt from the current UTC time instead of a fixed value. Accepts `hourly`, `daily`, `weekly`, or `monthly`. Weeks start on Sunday. The salt is recalculated for every request, so a page that stays open still rotates.
   *
   * This setting is ignored when `salt` is set. Like `salt`, it only takes effect when the server sets [`ENABLE_CLIENT_SALT`](https://docs.umami.is/docs/environment-variables#enable_client_salt).
   *
   * @see [https://docs.umami.is/docs/tracker-configuration#data-salt-rotation](https://docs.umami.is/docs/tracker-configuration#data-salt-rotation)
   */
  saltRotation?: SaltRotation;
  /**
   * Group events under a named [tag](https://docs.umami.is/docs/tags) for filtering and A/B testing. Tagged events can be filtered in the dashboard by their tag.
   */
  tag?: string;
  /**
   * Assign a custom name to the tracker script.
   *
   * @default script.js
   * @see [https://docs.umami.is/docs/environment-variables](https://docs.umami.is/docs/environment-variables)
   */
  trackerScriptName?: string;
}

interface Options extends UmamiOptions {
  /**
   * Enable tracking during development, including loading the recorder if opted in. This has no effect in production.
   *
   * @default false
   */
  enabledInDevelopment?: boolean;
  /**
   * Load one `recorder.js` for both Replays and Heatmaps. Enable either feature under **Replays & Heatmaps** in the website's Umami settings. The dashboard controls sampling, masking, duration, and blocked selectors.
   *
   * Requires Umami Cloud Business or Enterprise, or self-hosted Umami v3.1.0+ for Replays and v3.2.0+ for Heatmaps. Use v3.5.1 or later for ClientRouter Back/Forward tracking.
   *
   * Incompatible with `withPartytown`. With `autotrack: false` or `autoPageview: false`, call `umami.track()` promptly and make sure the collector returns a session. In v3.5.1, the recorder waits about five seconds after config loads and the document is ready.
   *
   * Obtain consent before loading where required and use masking and block selectors to protect sensitive content. Unsaved Cloud replays expire after 30 days; self-hosted replays are not deleted automatically. Heatmap previews need the dashboard origin in the tracked pages' `Content-Security-Policy: frame-ancestors` response header and no conflicting `X-Frame-Options`. In Umami v3.5.1, the recorder does not check `domains`, `doNotTrack`, or `localStorage["umami.disabled"]`; load the integration only where those opt-outs do not need to block recorder requests.
   *
   * @default false
   * @see https://docs.umami.is/docs/replays
   * @see https://docs.umami.is/docs/heatmaps
   */
  recorder?: boolean;
  /**
   * Serve the tracking script using [Partytown](https://partytown.qwik.dev/).
   *
   * @see [https://docs.astro.build/en/guides/integrations-guide/partytown/](https://docs.astro.build/en/guides/integrations-guide/partytown/)
   */
  withPartytown?: boolean;
}

const FETCH_CREDENTIALS_VALUES = ["omit", "same-origin", "include"] as const;
const SALT_ROTATION_VALUES = ["hourly", "daily", "weekly", "monthly"] as const;

const toInlineScriptLiteral = (value: string) =>
  JSON.stringify(value).replace(/</g, "\\u003C");

async function getInjectableWebAnalyticsContent({
  logger,
  mode,
  options,
}: {
  logger: AstroIntegrationLogger;
  mode: "development" | "production";
  options: OptionalExceptFor<Options, "id">;
}): Promise<string> {
  const {
    autotrack = true,
    autoPageview = true,
    beforeSendHandler,
    domains = [],
    doNotTrack = false,
    enabledInDevelopment = false,
    endpointUrl = "https://cloud.umami.is",
    environment,
    errors = false,
    excludeHash = false,
    excludeSearch = false,
    fetchCredentials,
    hostUrl,
    id,
    performance = false,
    recorder = false,
    release,
    salt,
    saltRotation,
    tag,
    trackerScriptName = "script.js",
    withPartytown = false,
  } = options;

  const configError = (message: string) => {
    if (mode === "production") {
      throw new Error(message);
    }

    logger.error(message);

    return `
      (function () {
        throw new Error(${toInlineScriptLiteral(`[astro-umami] ${message}`)});
      })()
    `;
  };

  if (typeof id !== "string" || id.trim() === "") {
    return configError("The `id` option is required.");
  }

  if (saltRotation !== undefined && !SALT_ROTATION_VALUES.includes(saltRotation)) {
    return configError(
      `Invalid \`saltRotation\` option: ${JSON.stringify(saltRotation)}. Expected one of ${SALT_ROTATION_VALUES.join(", ")}.`,
    );
  }

  if (fetchCredentials !== undefined && !FETCH_CREDENTIALS_VALUES.includes(fetchCredentials)) {
    return configError(
      `Invalid \`fetchCredentials\` option. Expected one of ${FETCH_CREDENTIALS_VALUES.map(value => `\`${value}\``).join(", ")}.`,
    );
  }

  if (recorder && withPartytown) {
    return configError("The `recorder` option cannot be used with `withPartytown`. The recorder needs the main thread.");
  }

  if (salt && saltRotation) {
    logger.warn("Both `salt` and `saltRotation` are set. `salt` wins, so `saltRotation` is ignored.");
  }

  const endpoint = new URL(endpointUrl);
  if (!endpoint.pathname.endsWith("/")) endpoint.pathname += "/";
  const trackerSrc = new URL(trackerScriptName, endpoint).href;
  const recorderSrc = recorder && (mode === "production" || enabledInDevelopment)
    ? new URL("recorder.js", endpoint).href
    : undefined;
  const configAsString = [
    !autotrack ? `script.setAttribute("data-auto-track", "${autotrack}")` : "",
    !autoPageview ? `script.setAttribute("data-auto-pageview", "${autoPageview}")` : "",
    beforeSendHandler ? `script.setAttribute("data-before-send", ${toInlineScriptLiteral(beforeSendHandler)})` : "",
    domains.length > 0
      ? `script.setAttribute("data-domains", ${toInlineScriptLiteral(domains.join(","))})`
      : "",
    doNotTrack ? `script.setAttribute("data-do-not-track", "${doNotTrack}")` : "",
    environment !== undefined
      ? `script.setAttribute("data-environment", ${toInlineScriptLiteral(environment)})`
      : "",
    errors === true ? `script.setAttribute("data-errors", "true")` : "",
    excludeHash ? `script.setAttribute("data-exclude-hash", "${excludeHash}")` : "",
    excludeSearch ? `script.setAttribute("data-exclude-search", "${excludeSearch}")` : "",
    fetchCredentials !== undefined
      ? `script.setAttribute("data-fetch-credentials", ${toInlineScriptLiteral(fetchCredentials)})`
      : "",
    performance ? `script.setAttribute("data-performance", "${performance}")` : "",
    release !== undefined ? `script.setAttribute("data-release", ${toInlineScriptLiteral(release)})` : "",
    salt ? `script.setAttribute("data-salt", ${toInlineScriptLiteral(salt)})` : "",
    saltRotation ? `script.setAttribute("data-salt-rotation", ${toInlineScriptLiteral(saltRotation)})` : "",
    tag ? `script.setAttribute("data-tag", ${toInlineScriptLiteral(tag)})` : "",
    withPartytown ? `script.setAttribute("type", "text/partytown")` : "",
  ]
    .filter(Boolean)
    .join(";\n");

  const development = mode === "development"
    ? enabledInDevelopment
      ? `localStorage.removeItem("umami.disabled");`
      : `localStorage.setItem("umami.disabled", "1");`
    : "";

  const appendScripts = `
    var script = createScript(${toInlineScriptLiteral(trackerSrc)});
    ${configAsString};
    document.head.appendChild(script);
    ${recorderSrc ? `document.head.appendChild(createScript(${toInlineScriptLiteral(recorderSrc)}));` : ""}
  `;

  return `
    (function () {
      // ClientRouter can replace the head without replacing the window.
      var key = Symbol.for(${toInlineScriptLiteral(`@yeskunall/astro-umami:${JSON.stringify([id, trackerSrc, hostUrl])}`)});
      if (window[key]) return;
      window[key] = true;

      ${development}

      function createScript(src) {
        var script = document.createElement("script");
        script.src = src;
        script.defer = true;
        ${recorderSrc ? "script.async = false;" : ""}
        script.setAttribute("data-website-id", ${toInlineScriptLiteral(id)});
        ${hostUrl !== undefined ? `script.setAttribute("data-host-url", ${toInlineScriptLiteral(hostUrl)});` : ""}
        return script;
      }

      ${withPartytown
        ? appendScripts
        : `
        // Let ClientRouter finish walking its live script list before inserting executable tags.
        queueMicrotask(function () { ${appendScripts} });
      `}
    })()
  `;
}

export default function umamiIntegration(options: OptionalExceptFor<Options, "id">): AstroIntegration {
  return {
    name: "@yeskunall/astro-umami",
    hooks: {
      "astro:config:setup": async ({ command, injectScript, logger }) => {
        const script = await getInjectableWebAnalyticsContent({
          logger,
          mode: command === "dev" ? "development" : "production",
          options,
        });

        injectScript("head-inline", script);
      },
    },
  };
}
