# astro-umami

> An [Astro integration](https://docs.astro.build/en/guides/integrations-guide/) to add [Umami Analytics](https://umami.is/) to your website.

[![Ask DeepWiki](https://img.shields.io/badge/Ask-DeepWiki-8B5CF6)](https://deepwiki.com/yeskunall/astro-umami)
[![Greptile: The War on Bugs](https://www.greptile.com/badge.svg)](https://www.greptile.com/?ref=yeskunall/astro-umami)
[![E2E tests](https://github.com/yeskunall/astro-umami/actions/workflows/test.yml/badge.svg?branch=main)](https://github.com/yeskunall/astro-umami/actions/workflows/test.yml)
[![license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/yeskunall/astro-umami/blob/main/license)
[![npm version](https://badge.fury.io/js/@yeskunall%2Fastro-umami.svg)](https://badge.fury.io/js/@yeskunall%2Fastro-umami)
![monthly downloads](https://img.shields.io/npm/dm/@yeskunall/astro-umami.svg?logo=npm)

## Highlights

- Loads Umami once per document and lets Umami track [ClientRouter](https://docs.astro.build/en/guides/view-transitions/) navigation
- Supports opt-in [Replays and Heatmaps](#enable-replays-and-heatmaps)
- Disables events and pageviews during development (opt-in via [`enabledInDevelopment`](#enable-tracking-during-development))
- Supports all [configuration](https://docs.umami.is/docs/tracker-configuration) options, unlike [`astro-analytics`](https://github.com/Destiner/astro-analytics)
- Provides inline documentation for all configuration options (thanks to [TypeScript](https://github.com/yeskunall/astro-umami/blob/main/packages/astro-umami/src/index.ts#L9))
- (_Optionally_) Serve the tracking script using [Partytown](https://partytown.qwik.dev/) (v0.0.5 onwards)
- **Actively maintained**
- **Zero dependencies**

## Usage

### Install

Run the following from your project directory and follow the prompts:

```sh
pnpm astro add @yeskunall/astro-umami@0.0.10
```

This will install and make the appropriate changes to your Astro config automatically.

### Manual install

1. Install the required dependencies

```sh
pnpm add @yeskunall/astro-umami@0.0.10
```

2. Add the integration to your Astro config:

```diff
+import umami from "@yeskunall/astro-umami";

 export default defineConfig({
   integrations: [
+    umami({ id: "94db1cb1-74f4-4a40-ad6c-962362670409" }),
   ],
 });
```

### Enable tracking during development

```diff
 export default defineConfig({
   integrations: [
     umami({
       id: "94db1cb1-74f4-4a40-ad6c-962362670409",
+      enabledInDevelopment: true,
     }),
   ],
 });
```

### Enable Replays and Heatmaps

In your website settings in Umami, open **Replays & Heatmaps** and enable **Replays**, **Heatmaps**, or both. Add `recorder: true` to the integration:

```ts
umami({
  id: "94db1cb1-74f4-4a40-ad6c-962362670409",
  recorder: true,
});
```

The same `recorder.js` supports both features. Set sampling, replay masking, maximum duration, and blocked selectors in the dashboard. By default the integration loads only the main tracker. In `astro dev` it skips the recorder unless you also set `enabledInDevelopment: true`.

On Umami Cloud, both features require a [Business or Enterprise plan](https://umami.is/pricing). On self-hosted Umami, [Replays](https://docs.umami.is/docs/replays) are available from v3.1.0 and [Heatmaps](https://docs.umami.is/docs/heatmaps) from v3.2.0. This integration was tested with [v3.5.1](https://github.com/umami-software/umami/releases/tag/v3.5.1), which fixes tracker pageviews on browser Back and Forward. Use v3.5.1 or later with ClientRouter.

**Session and Partytown.** The recorder runs on the main thread after the tracker and cannot be combined with `withPartytown: true`. If you set `autotrack: false` or `autoPageview: false`, call `umami.track()` promptly and make sure the collector responds successfully with a session. In v3.5.1, once the recorder has fetched its configuration and the document is ready, it waits about five seconds for the session before giving up. The integration does not send a pageview on your behalf.

**Replay privacy.** Obtain consent before loading the recorder where required. `recorder: true` loads it automatically and does not wait for a consent prompt. Use strict masking for page text in addition to input masking, and a block selector such as `.sensitive-widget` to fully exclude sensitive elements. Verify what your configuration captures before collecting real sessions. Unsaved Cloud replays expire after 30 days. Self-hosted Umami does not delete replays automatically, so set a retention policy for your instance.

In Umami v3.5.1, `recorder.js` does not check `domains`, `doNotTrack`, or `localStorage["umami.disabled"]`. On an excluded page the tracker creates no session, but the browser still downloads the recorder and requests its configuration. Setting `umami.disabled` after a session exists stops tracker requests but does not stop recorder uploads. Do not load the integration where those opt-outs must also block recorder requests.

**Heatmap previews.** Heatmaps work independently of Replays and overlay clicks and scroll depth on a live iframe. On the tracked pages, allow the dashboard origin in the `Content-Security-Policy` response header, for example `frame-ancestors 'self' https://cloud.umami.is`, and remove conflicting `X-Frame-Options` headers. For self-hosting, use the origin where you open the dashboard.

### Use a self-hosted endpoint or proxy

`endpointUrl` is the directory that serves the scripts. The integration keeps the protocol, port, and base path, with or without a trailing slash.

| `endpointUrl` | Tracker URL | Recorder URL with `recorder: true` |
| --- | --- | --- |
| `https://cloud.umami.is` (default) | `https://cloud.umami.is/script.js` | `https://cloud.umami.is/recorder.js` |
| `http://localhost:3000` | `http://localhost:3000/script.js` | `http://localhost:3000/recorder.js` |
| `https://example.com/umami/` | `https://example.com/umami/script.js` | `https://example.com/umami/recorder.js` |

`trackerScriptName` renames only the tracker. Set `hostUrl` (for example, `https://collector.example.com/umami`) to send data somewhere other than the scripts' default collector without changing where the scripts load. In v3.5.1 the recorder fetches `/api/websites/<website-id>/recorder` and posts to `/api/record` under the collector base. A proxy must allow both routes without browser cookies, even if `fetchCredentials: "include"` is needed for the tracker's `/api/send` requests.

###### For all configurable options, see the [interface](https://github.com/yeskunall/astro-umami/blob/main/packages/astro-umami/src/index.ts#L9).
