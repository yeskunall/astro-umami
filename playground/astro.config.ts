import process from "node:process";
import { fileURLToPath } from "node:url";
import { defineConfig } from "astro/config";
import { createIntegrationWatcher } from "./integrations/watcher";

const scenario = process.env.PLAYGROUND_SCENARIO ?? "default";
const { default: packageName } = await import("@yeskunall/astro-umami");
const id = "94db1cb1-74f4-4a40-ad6c-962362670409";
const recorderOptions = {
  id,
  recorder: true,
  enabledInDevelopment: scenario === "recorder",
  endpointUrl: "http://127.0.0.1:4322/umami",
  trackerScriptName: "tracker.js",
  ...(scenario === "recorder-host" && {
    endpointUrl: "http://127.0.0.1:4322/umami/",
    hostUrl: "http://127.0.0.1:4323/collect",
    fetchCredentials: "include" as const,
  }),
};

// https://astro.build/config
export default defineConfig({
  integrations: [
    packageName(scenario === "enabled-in-development"
      ? {
          enabledInDevelopment: true,
          errors: false,
          id,
        }
      : scenario === "auto-pageview"
        ? {
            autoPageview: false,
            id,
            recorder: true,
          }
        : scenario === "recorder" || scenario === "recorder-host"
          ? recorderOptions
          : {
              autotrack: false,
              beforeSendHandler: "beforeSendHandler",
              doNotTrack: true,
              environment: "staging \"preview\"\\\n</script><script>window.environmentBrokeOut = true</script>",
              errors: true,
              excludeHash: true,
              excludeSearch: true,
              fetchCredentials: "include",
              id,
              domains: ["example.com", "com.example"],
              hostUrl: "https://analytics.eu.umami.is",
              performance: true,
              release: "web@1.4.2 \"preview\"\\branch\n</script>",
              salt: "2026-10-30\"\\</script>",
              saltRotation: "daily",
              tag: "spring \"sale\" from C:\\temp\n</script><script>window.umamiBrokeOut = true</script>",
              withPartytown: true,
            }),
    createIntegrationWatcher(
      fileURLToPath(
        new URL("../packages/astro-umami/dist", import.meta.url),
      ),
    ),
  ],
});
