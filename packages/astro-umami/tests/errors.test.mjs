import assert from "node:assert/strict";
import test from "node:test";
import { runInNewContext } from "node:vm";
import umami from "../dist/index.js";

for (const [name, options, expected] of [
  ["enabled", { errors: true }, "true"],
  ["disabled", { errors: false }, undefined],
  ["omitted", {}, undefined],
]) {
  test(`error tracking ${name}`, async () => {
    let content;
    await umami({ id: "test", ...options }).hooks["astro:config:setup"]({
      command: "build",
      injectScript: (_, script) => { content = script; },
      logger: { error() {}, warn() {} },
    });
    const attributes = {};
    runInNewContext(content, {
      document: {
        createElement: () => ({ setAttribute: (key, value) => { attributes[key] = value; } }),
        querySelector: selector => selector === "head" ? { appendChild() {} } : null,
      },
    });
    assert.equal(attributes["data-errors"], expected);
  });
}
