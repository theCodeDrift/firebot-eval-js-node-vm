import firebot, { type Plugin } from "@crowbartools/firebot-types";

import { evalJsEffect } from "./eval-js-effect.js";

// Replaced at build time with the version in package.json.
declare const VERSION: string;

// A Firebot plugin (5.67+). It only declares the effect: Firebot registers
// everything under `registers` when the plugin loads and unregisters it when
// the plugin unloads, so there is no run/stop of our own.
//
// `firebot` is the plugin API. Firebot supplies the module at require time;
// the npm package is types only, so the bundle leaves it external.
const plugin: Plugin = {
  manifest: {
    name: "Evaluate JavaScript (vm)",
    description:
      "Evaluate JavaScript in a node:vm context, without the browser window per run that leaks in Firebot's own effect (crowbartools/Firebot#2950).",
    author: "codedrift",
    version: VERSION,
    repo: "https://github.com/theCodeDrift/firebot-eval-js-node-vm",
    // Firebot renders this with the solid style, so a brand icon such as fa-js
    // would come out blank.
    icon: { type: "font-awesome", name: "fa-code" },
    minimumFirebotVersion: { major: 5, minor: 67 },
  },
  registers: {
    effects: [() => evalJsEffect(firebot.logger)],
  },
};

export default plugin;
