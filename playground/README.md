# Run the playground checks

From the repository root, run `pnpm install --frozen-lockfile`, `pnpm build`, and `pnpm --filter playground exec playwright install chromium --no-shell`. The recorder tests need the unmodified browser bundles from the Umami v3.5.1 release image. Copy them out without starting Umami (Podman also works):

```sh
export UMAMI_BUNDLES_DIR="$(mktemp -d)"
container=$(docker create ghcr.io/umami-software/umami:3.5.1@sha256:3a7d6bc4a873db874c0674fd38cddb2507d416dc7beccacd19e2d196d02222a0)
docker cp "$container:/app/public/script.js" "$UMAMI_BUNDLES_DIR/script.js"
docker cp "$container:/app/public/recorder.js" "$UMAMI_BUNDLES_DIR/recorder.js"
docker rm "$container"
```

Run `pnpm test` for all scenarios or `pnpm --filter playground test:recorder` for just the recorder. Playwright starts Astro on port 4321 and serves the bundles and controlled collector on ports 4322 and 4323. The test collector issues an opaque session cache value that the released browser scripts must return on uploads. No live Umami account or database is needed.
