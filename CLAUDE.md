# firebot-eval-js-node-vm

A Firebot plugin (5.67+ plugin format) that registers an Evaluate JavaScript (vm) effect. See `README.md` for what it does and why.

## Constraints

- The build produces one CommonJS file, since Firebot loads exactly one file per plugin. `scripts/bundle.ts` is the only esbuild config. The build and `src/main.test.ts` both use it.
- `@crowbartools/firebot-types` is types only on npm (its `index.js` throws). Firebot supplies the real module when the plugin requires it, so the bundle keeps it external and the test fakes that require.
- Register things through the plugin's `registers` so Firebot unregisters them on unload. Don't add a `getScriptManifest`: Firebot would load the file as a legacy script.
- Don't change `EFFECT_ID` (`ohai:eval-js`). Every effect configured in Firebot points at it.
- `optionsController` in `src/eval-js-effect.ts` gets shipped to Firebot's Angular frontend as source, so it can't reference anything imported.
- `src/engine.ts` is the package's public export (`firebot-eval-js-node-vm/engine`), and ohai's test harness depends on it. Keep it free of dependencies.

## Checks

Run all of these before calling a change done:

```bash
pnpm typecheck
pnpm test
pnpm format:check
```

## Releases

- A change users would notice ships with a changeset (`pnpm changeset`). Don't edit `version` in `package.json` or `CHANGELOG.md` by hand: the Version Packages pull request does that, and merging it releases on GitHub (`.github/workflows/release.yml`).
- The package is `private`: releases go to GitHub with the built file attached, never to npm.

## Git commits

- Always run `git commit` with `-S`. If signing fails, offer the commit message instead.
- Never add AI attribution, co-author trailers, session ids, or transcript links.
