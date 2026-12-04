// Bundles the plugin into the single CommonJS file Firebot loads, copies it into
// the active Firebot profile's scripts folder when there is one, and asks a
// running Firebot to reload it. Run with `pnpm build`.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { bundle, OUTPUT } from "./bundle.js";

// Where Firebot keeps its data on each platform.
function firebotDataDir(): string {
  const home = os.homedir();
  switch (process.platform) {
    case "win32":
      return path.join(
        process.env.APPDATA ?? path.join(home, "AppData/Roaming"),
        "Firebot/v5",
      );
    case "darwin":
      return path.join(home, "Library/Application Support/Firebot/v5");
    default:
      return path.join(home, ".config/Firebot/v5");
  }
}

// The profile Firebot last logged into, falling back to its default, Main.
function activeProfile(dataDir: string): string {
  try {
    const settings = JSON.parse(
      fs.readFileSync(path.join(dataDir, "global-settings.json"), "utf8"),
    ) as { profiles?: { loggedInProfile?: string } };
    return settings.profiles?.loggedInProfile ?? "Main";
  } catch {
    return "Main";
  }
}

// Firebot 5.67+ restarts a plugin from its local API. Best effort: Firebot may
// not be running, or may be on another machine.
async function requestReload(fileName: string): Promise<void> {
  try {
    const response = await fetch(
      "http://localhost:7472/api/v1/plugins/restart",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileName }),
        signal: AbortSignal.timeout(2_000),
      },
    );
    console.log(
      response.ok
        ? "asked Firebot to reload the plugin"
        : `Firebot answered ${response.status}; reload it by hand`,
    );
  } catch {
    console.log("Firebot isn't reachable on localhost; reload it by hand");
  }
}

// FIREBOT_SCRIPTS_DIR wins; otherwise the active profile on this machine.
const dataDir = firebotDataDir();
const firebotScripts =
  process.env.FIREBOT_SCRIPTS_DIR ??
  path.join(dataDir, "profiles", activeProfile(dataDir), "scripts");

const outfile = path.join(import.meta.dirname, "..", "dist", OUTPUT);

await bundle(outfile);
console.log(`built ${path.relative(process.cwd(), outfile)}`);

if (fs.existsSync(firebotScripts)) {
  fs.copyFileSync(outfile, path.join(firebotScripts, OUTPUT));
  console.log(`copied to ${firebotScripts}`);
  await requestReload(OUTPUT);
} else {
  console.log(
    `no Firebot scripts folder at ${firebotScripts}; set FIREBOT_SCRIPTS_DIR to copy`,
  );
}
