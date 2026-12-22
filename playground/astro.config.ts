import process from "node:process";
import { fileURLToPath } from "node:url";
import { defineConfig } from "astro/config";
import { createIntegrationWatcher } from "./integrations/watcher";

const scenario = process.env.PLAYGROUND_SCENARIO ?? "default";
const { default: packageName } = await import("@yeskunall/astro-umami");

// https://astro.build/config
export default defineConfig({
  integrations: [
    packageName(scenario === "enabled-in-development"
      ? {
          enabledInDevelopment: true,
          errors: false,
          id: "94db1cb1-74f4-4a40-ad6c-962362670409",
        }
      : scenario === "auto-pageview"
        ? {
            autoPageview: false,
            enabledInDevelopment: true,
            id: "94db1cb1-74f4-4a40-ad6c-962362670409",
          }
        : {
            autotrack: false,
            beforeSendHandler: "beforeSendHandler",
            doNotTrack: true,
            enabledInDevelopment: true,
            environment: "staging \"preview\"\\\n</script><script>window.environmentBrokeOut = true</script>",
            errors: true,
            excludeHash: true,
            excludeSearch: true,
            fetchCredentials: "include",
            id: "94db1cb1-74f4-4a40-ad6c-962362670409",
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
