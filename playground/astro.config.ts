import process from "node:process";
import { fileURLToPath } from "node:url";
import { defineConfig } from "astro/config";
import { createIntegrationWatcher } from "./integrations/watcher";

const scenario = process.env.PLAYGROUND_SCENARIO ?? "default";
const { default: packageName } = await import("@yeskunall/astro-umami");
const credentialScenarios = new Map<string, Parameters<typeof packageName>[0]["fetchCredentials"]>([
  ["fetch-credentials-omitted", undefined],
  ["fetch-credentials-omit", "omit"],
  ["fetch-credentials-same-origin", "same-origin"],
  ["fetch-credentials-include", "include"],
]);
const id = "94db1cb1-74f4-4a40-ad6c-962362670409";

// https://astro.build/config
export default defineConfig({
  integrations: [
    packageName(credentialScenarios.has(scenario)
      ? {
          enabledInDevelopment: true,
          fetchCredentials: credentialScenarios.get(scenario),
          hostUrl: "http://localhost:4321",
          id,
        }
      : scenario === "enabled-in-development"
        ? {
            enabledInDevelopment: true,
            id,
          }
        : scenario === "auto-pageview"
          ? {
              autoPageview: false,
              id,
            }
          : {
              autotrack: false,
              beforeSendHandler: "beforeSendHandler",
              doNotTrack: true,
              excludeHash: true,
              excludeSearch: true,
              id,
              domains: ["example.com", "com.example"],
              hostUrl: "https://analytics.eu.umami.is",
              performance: true,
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
