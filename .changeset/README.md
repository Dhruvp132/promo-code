# Changesets

This directory is used by [Changesets](https://github.com/changesets/changesets) to manage versioning and changelogs for the `@promo` packages.

## Adding a changeset

Before merging a PR that changes the published packages, run:

```bash
bun changeset
```

This will prompt you for which packages changed, what kind of change it is
(major/minor/patch), and a summary for the changelog.

## Releasing

`bun run version-packages` consumes pending changesets and bumps package
versions + changelogs. `bun run release` builds and publishes to npm with
provenance. In CI, this is automated by `.github/workflows/release.yml`.
