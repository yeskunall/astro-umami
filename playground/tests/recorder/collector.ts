import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { resolve } from "node:path";
import process from "node:process";
import { setTimeout } from "node:timers/promises";

export const website = "94db1cb1-74f4-4a40-ad6c-962362670409";
export const session = { cache: "local-session", sessionId: "session", visitId: "visit" };

export async function startCollector(replayEnabled: boolean, heatmapEnabled: boolean) {
  const dir = process.env.UMAMI_BUNDLES_DIR;
  if (!dir) throw new Error("Set UMAMI_BUNDLES_DIR to the v3.5.1 release bundle directory (see playground/README.md).");
  const [tracker, recorder] = await Promise.all(["script.js", "recorder.js"].map(file => readFile(resolve(dir, file))));
  const requests: { url: string; cache?: string | string[]; cookie?: string }[] = [];
  const pageviews: string[] = [];
  const uploads: {
    type: string;
    payload: { website: string; events: { type: string | number; url?: string; pageX?: number; timestamp: number }[] };
  }[] = [];
  const gate = Promise.withResolvers<typeof session>();
  const servers = [4322, 4323].map(port => createServer(async (req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "http://127.0.0.1:4321");
    res.setHeader("Access-Control-Allow-Credentials", "true");
    res.setHeader("Access-Control-Allow-Headers", req.headers["access-control-request-headers"] ?? "*");
    res.setHeader("Cache-Control", "no-store");
    if (req.method === "OPTIONS") {
      res.writeHead(204).end();
      return;
    }

    requests.push({ url: `http://127.0.0.1:${port}${req.url}`, cache: req.headers["x-umami-cache"], cookie: req.headers.cookie });
    if (port === 4322 && (req.url === "/umami/tracker.js" || req.url === "/umami/recorder.js")) {
      // Let the recorder download first so using unordered dynamic scripts fails.
      if (req.url.endsWith("tracker.js")) await setTimeout(150);
      res.writeHead(200, { "Content-Type": "text/javascript" }).end(req.url.endsWith("tracker.js") ? tracker : recorder);
      return;
    }

    const base = port === 4322 ? "/umami" : "/collect";
    res.setHeader("Content-Type", "application/json");
    if (req.url === `${base}/api/websites/${website}/recorder`) {
      res.end(JSON.stringify({ enabled: true, replayEnabled, heatmapEnabled, sampleRate: 1, heatmapSampleRate: 1 }));
    }
    else if (req.url === `${base}/api/send` || req.url === `${base}/api/record`) {
      const chunks = await Array.fromAsync(req);
      const body = JSON.parse(Buffer.concat(chunks).toString());
      if (req.url.endsWith("/send")) {
        if (body.type === "event" && !body.payload.name && body.payload.website === website) {
          pageviews.push(body.payload.url);
        }
        res.end(JSON.stringify(await gate.promise));
      }
      else {
        uploads.push(body);
        res.end("{}");
      }
    }
    else {
      res.writeHead(404).end();
    }
  }));
  for (const [index, server] of servers.entries()) {
    await new Promise<void>((resolve, reject) => {
      server.once("error", reject).listen(4322 + index, "127.0.0.1", resolve);
    });
  }

  return {
    requests,
    pageviews,
    uploads,
    releaseSession: () => gate.resolve(session),
    close: () => Promise.all(servers.map(server => new Promise<void>((resolve) => {
      server.close(() => resolve());
      server.closeAllConnections();
    }))),
  };
}
