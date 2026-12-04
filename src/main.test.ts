import fs from "node:fs";
import Module, { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";

import type {
  EffectType,
  Plugin,
  PluginContext,
} from "@crowbartools/firebot-types";
import { afterEach, describe, expect, it, vi } from "vitest";

import { bundle, FIREBOT_API, OUTPUT } from "../scripts/bundle.js";
import { EFFECT_ID } from "./eval-js-effect.js";

type Effect = EffectType<{ code: string; parameters?: string[] }>;
type Load = (request: string, ...rest: unknown[]) => unknown;

const moduleLoader = Module as unknown as { _load: Load };
const originalLoad = moduleLoader._load;

afterEach(() => {
  moduleLoader._load = originalLoad;
});

// Builds the bundle the way `pnpm build` does and loads it the way Firebot
// does: a bare require, with Firebot's interceptor answering the require of
// the plugin API, then the `default` export. That way the test covers the
// shape Firebot sees as well as the TypeScript.
async function loadPlugin() {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "eval-js-node-vm-"));
  const outfile = path.join(directory, OUTPUT);
  await bundle(outfile);

  const logger = {
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  };
  const api = { logger };
  moduleLoader._load = function (request, ...rest) {
    if (request === FIREBOT_API)
      return { __esModule: true, ...api, default: api };
    return originalLoad.call(this, request, ...rest);
  };

  const loaded = createRequire(import.meta.url)(outfile) as {
    default?: Plugin;
  };
  return { plugin: (loaded.default ?? loaded) as Plugin, logger };
}

// Resolves `registers.effects` the way Firebot's plugin executor does: an entry
// is either an effect or a function of the plugin context that returns one.
async function registeredEffects(plugin: Plugin): Promise<Effect[]> {
  const context: PluginContext = { parameters: {} };
  return Promise.all(
    (plugin.registers?.effects ?? []).map(
      async (entry) =>
        (typeof entry === "function" ? await entry(context) : entry) as Effect,
    ),
  );
}

const trigger = (metadata: Record<string, unknown> = {}) =>
  ({ type: "manual", metadata }) as unknown as Parameters<
    Effect["onTriggerEvent"]
  >[0]["trigger"];

async function fire(effect: Effect, code: string, parameters: string[] = []) {
  return effect.onTriggerEvent({
    effect: { id: "test", type: EFFECT_ID, code, parameters },
    trigger: trigger({ username: "codedrift" }),
    sendDataToOverlay: () => {},
    outputs: {},
    abortSignal: new AbortController().signal,
  });
}

async function loaded() {
  const { plugin, logger } = await loadPlugin();
  const effects = await registeredEffects(plugin);
  return { plugin, logger, effects, effect: effects[0]! };
}

describe("the bundled plugin", () => {
  it("is a new-style plugin with a manifest", async () => {
    const { plugin } = await loaded();
    expect(plugin.manifest).toMatchObject({
      name: "Evaluate JavaScript (vm)",
      version: expect.stringMatching(/^\d+\.\d+\.\d+$/),
      minimumFirebotVersion: { major: 5, minor: 67 },
    });
    // Firebot treats anything without a manifest as a legacy script.
    expect(plugin).not.toHaveProperty("getScriptManifest");
  });

  it("registers the effect under its original id", async () => {
    const { effects } = await loaded();
    expect(effects.map((effect) => effect.definition.id)).toEqual([EFFECT_ID]);
  });

  it("evaluates code into the jsResult output", async () => {
    const { effect } = await loaded();
    await expect(
      fire(effect, "return parameters[0] + ' ' + metadata.username;", ["hi"]),
    ).resolves.toEqual({
      success: true,
      outputs: { jsResult: "hi codedrift" },
    });
  });

  it("logs a failing script and reports failure", async () => {
    const { effect, logger } = await loaded();
    await expect(fire(effect, 'throw new Error("boom");')).resolves.toBe(false);
    expect(logger.error).toHaveBeenCalledWith(expect.stringContaining("boom"));
  });

  it("routes the script's console into Firebot's log", async () => {
    const { effect, logger } = await loaded();
    await fire(effect, 'console.log("count", 3);');
    expect(logger.info).toHaveBeenCalledWith("(evalJS vm) count 3");
  });

  it("gives scripts the host's fetch", async () => {
    const { effect } = await loaded();
    await expect(fire(effect, "return typeof fetch;")).resolves.toMatchObject({
      outputs: { jsResult: "function" },
    });
  });
});
