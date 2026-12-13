import { defineConfig } from "tsup";

export default defineConfig([
  {
    entry: ["src/index.ts", "src/cli.ts"],
    format: ["esm"],
    dts: { entry: "src/index.ts" },
    sourcemap: true,
    clean: true,
    splitting: true,
    target: "es2022",
    platform: "node",
  },
  {
    // One file with viem inside, so the page works from a local file with no server.
    entry: { "verify.browser": "src/browser.ts" },
    format: ["iife"],
    globalName: "VindexaVerify",
    outExtension: () => ({ js: ".js" }),
    noExternal: [/.*/],
    minify: true,
    target: "es2020",
    platform: "browser",
  },
]);
