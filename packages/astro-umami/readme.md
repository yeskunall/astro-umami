# astro-umami

> An [Astro integration](https://docs.astro.build/en/guides/integrations-guide/) to add [Umami Analytics](https://umami.is/) to your website.

[![Ask DeepWiki](https://img.shields.io/badge/Ask-DeepWiki-8B5CF6)](https://deepwiki.com/yeskunall/astro-umami)
[![Greptile: The War on Bugs](https://www.greptile.com/badge.svg)](https://www.greptile.com/?ref=yeskunall/astro-umami)
[![E2E tests](https://github.com/yeskunall/astro-umami/actions/workflows/test.yml/badge.svg?branch=main)](https://github.com/yeskunall/astro-umami/actions/workflows/test.yml)
[![license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/yeskunall/astro-umami/blob/main/license)
[![npm version](https://badge.fury.io/js/@yeskunall%2Fastro-umami.svg)](https://badge.fury.io/js/@yeskunall%2Fastro-umami)
![monthly downloads](https://img.shields.io/npm/dm/@yeskunall/astro-umami.svg?logo=npm)

## Highlights

- Automatically detects if you’re using [View Transitions](https://docs.astro.build/en/guides/view-transitions/) and adds a [`data-astro-rerun`](https://docs.astro.build/en/guides/view-transitions/#data-astro-rerun) attribute
- Disables events and pageviews during development (opt-in via [`enabledInDevelopment`](#enable-tracking-during-development))
- Supports [tracker configuration](https://docs.umami.is/docs/tracker-configuration) options through the [integration options](https://github.com/yeskunall/astro-umami/blob/main/packages/astro-umami/src/index.ts#L9)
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

For all integration options, see the [interface](https://github.com/yeskunall/astro-umami/blob/main/packages/astro-umami/src/index.ts#L9).

### Identify visitors

The integration does not expose Umami's [`data-distinct-id`](https://docs.umami.is/docs/tracker-configuration#data-distinct-id) option. A distinct ID identifies an individual visitor, while options in `astro.config.ts` are shared across the deployment. Setting one ID there would associate different visitors with the same identity.

To identify a visitor from the first pageview, supply their ID before the tracker loads, for example in a page rendered per request. Umami v3.5.0 and later also accepts `distinctId` in [`window.umamiConfig`](https://docs.umami.is/docs/tracker-configuration#windowumamiconfig). Ensure visitor-specific output is not shared through a cache. If the visitor logs in after the page loads, use [`umami.identify()`](https://docs.umami.is/docs/distinct-ids#set-the-id-after-the-page-loads) instead.
