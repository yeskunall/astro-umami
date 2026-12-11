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
   * The endpoint where your Umami instance is located.
   *
   * @default https://cloud.umami.is
   * @example https://umami-on.fly.dev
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
   * @remarks [`fetchCredentials`](https://developer.mozilla.org/en-US/docs/Web/API/RequestInit#credentials) does not apply to requests sent to report errors. Those always use `omit`.
   *
   * @default omit
   * @see [https://docs.umami.is/docs/tracker-configuration#data-fetch-credentials](https://docs.umami.is/docs/tracker-configuration#data-fetch-credentials)
   */
  fetchCredentials?: FetchCredentials;
  /**
   * Override the location where your analytics data is sent.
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
   * Enable tracking during development. This has no effect in production.
   *
   * @default false
   */
  enabledInDevelopment?: boolean;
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

function booleanTrackerAttribute(
  logger: AstroIntegrationLogger,
  option: string,
  value: unknown,
  attribute: string,
  defaultValue: boolean,
): string {
  if (value === undefined) {
    return "";
  }

  if (typeof value !== "boolean") {
    logger.warn(`Invalid \`${option}\` option. Expected a boolean. Using the default (${defaultValue}).`);
    return "";
  }

  return value === defaultValue ? "" : `script.setAttribute("${attribute}", "${value}")`;
}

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
    autotrack,
    autoPageview,
    beforeSendHandler,
    domains = [],
    doNotTrack,
    enabledInDevelopment = false,
    endpointUrl = "https://cloud.umami.is",
    environment,
    errors,
    excludeHash,
    excludeSearch,
    fetchCredentials,
    hostUrl = "https://cloud.umami.is",
    id,
    performance,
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

  if (salt && saltRotation) {
    logger.warn("Both `salt` and `saltRotation` are set. `salt` wins, so `saltRotation` is ignored.");
  }

  const hostname = new URL(endpointUrl).hostname;
  const src = `https://${hostname}/${trackerScriptName}`;
  const configAsString = [
    booleanTrackerAttribute(logger, "autotrack", autotrack, "data-auto-track", true),
    booleanTrackerAttribute(logger, "autoPageview", autoPageview, "data-auto-pageview", true),
    beforeSendHandler ? `script.setAttribute("data-before-send", ${toInlineScriptLiteral(beforeSendHandler)})` : "",
    domains.length > 0
      ? `script.setAttribute("data-domains", ${toInlineScriptLiteral(domains.join(","))})`
      : "",
    booleanTrackerAttribute(logger, "doNotTrack", doNotTrack, "data-do-not-track", false),
    environment !== undefined
      ? `script.setAttribute("data-environment", ${toInlineScriptLiteral(environment)})`
      : "",
    booleanTrackerAttribute(logger, "errors", errors, "data-errors", false),
    booleanTrackerAttribute(logger, "excludeHash", excludeHash, "data-exclude-hash", false),
    booleanTrackerAttribute(logger, "excludeSearch", excludeSearch, "data-exclude-search", false),
    fetchCredentials !== undefined
      ? `script.setAttribute("data-fetch-credentials", ${toInlineScriptLiteral(fetchCredentials)})`
      : "",
    hostUrl !== "https://cloud.umami.is"
      ? `script.setAttribute("data-host-url", ${toInlineScriptLiteral(hostUrl)})`
      : "",
    booleanTrackerAttribute(logger, "performance", performance, "data-performance", false),
    release !== undefined ? `script.setAttribute("data-release", ${toInlineScriptLiteral(release)})` : "",
    salt ? `script.setAttribute("data-salt", ${toInlineScriptLiteral(salt)})` : "",
    saltRotation ? `script.setAttribute("data-salt-rotation", ${toInlineScriptLiteral(saltRotation)})` : "",
    tag ? `script.setAttribute("data-tag", ${toInlineScriptLiteral(tag)})` : "",
    withPartytown ? `script.setAttribute("type", "text/partytown")` : "",
  ]
    .filter(Boolean)
    .join(";\n");

  const commonScript = `
    var script = document.createElement("script");
    var viewTransitionsEnabled = document.querySelector("meta[name='astro-view-transitions-enabled']")?.content;

    script.setAttribute("src", ${toInlineScriptLiteral(src)});
    script.setAttribute("defer", true);
    script.setAttribute("data-website-id", ${toInlineScriptLiteral(id)});
    ${configAsString};

    if (!!viewTransitionsEnabled) {
      script.setAttribute("data-astro-rerun", true);
    }

    var head = document.querySelector("head");
    head.appendChild(script);
  `;

  if (mode === "development") {
    if (enabledInDevelopment) {
      return `
        (function () {
          localStorage.removeItem("umami.disabled");

          ${commonScript}
        })()
      `;
    }

    return `
      (function () {
        localStorage.setItem("umami.disabled", "1");

        ${commonScript}
      })()
    `;
  }

  return `
    (function () {
      ${commonScript}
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
