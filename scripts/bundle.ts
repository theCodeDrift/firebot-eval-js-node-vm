// The one esbuild configuration, shared by the build and by the test that loads
// the bundle the way Firebot does.
//
// Firebot loads a plugin with a bare `require` and takes its `default` export.
// `@crowbartools/firebot-types` stays external: Firebot hands the plugin API to
// that require, and the npm package itself is types only (it throws if run).

import fs from "node:fs";
import path from "node:path";

import { build } from "esbuild";

export const OUTPUT = "firebot-eval-js-node-vm.js";

export const FIREBOT_API = "@crowbartools/firebot-types";

const root = path.join(import.meta.dirname, "..");
const { version } = JSON.parse(
  fs.readFileSync(path.join(root, "package.json"), "utf8"),
) as { version: string };

export async function bundle(outfile: string): Promise<void> {
  await build({
    entryPoints: [path.join(root, "src/main.ts")],
    outfile,
    bundle: true,
    platform: "node",
    format: "cjs",
    target: "node20",
    external: [FIREBOT_API],
    define: { VERSION: JSON.stringify(version) },
    logLevel: "warning",
  });
}
