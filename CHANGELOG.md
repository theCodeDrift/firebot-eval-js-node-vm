# firebot-eval-js-node-vm

## 2.0.0

### Major Changes

- 9911359: Ships as a Firebot plugin in the 5.67 plugin format instead of a legacy startup script, so it now needs Firebot 5.67 or later. The effect id (`ohai:eval-js`) is unchanged, so effects you already set up keep working. `pnpm build` now finds the active Firebot profile on Windows, macOS and Linux and asks a running Firebot to reload the plugin.
