# Changesets

Each pull request that changes what users get adds a changeset: run `pnpm changeset`, pick the bump, and write a line for the changelog. Docs, CI and chores can skip it.

On `main`, the release workflow keeps a "Version Packages" pull request open that applies the pending changesets to `package.json` and `CHANGELOG.md`. Merging it releases that version on GitHub with the built plugin attached. See [changesets](https://github.com/changesets/changesets) for the format.
