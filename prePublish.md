[Certain] The mistake people make after finishing the code is publishing from the monorepo root blindly and accidentally shipping internal files, broken exports, or workspace references.

You need to verify each package independently before publishing.

Here’s the correct release flow for your `@promo` monorepo.

---

# 1. Verify package structure first

Each publishable package MUST contain:

```txt
packages/
  core/
    package.json
    README.md
    dist/
```

Same for:

* `@promo/core`
* `@promo/adapters`
* `@promo/studio`
* `@promo/memory`

---

# 2. Every package.json must contain these fields

Example:

```json
{
  "name": "@promo/core",
  "version": "1.0.0",
  "type": "module",
  "main": "./dist/index.js",
  "types": "./dist/index.d.ts",
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "import": "./dist/index.js"
    }
  },
  "files": [
    "dist",
    "README.md"
  ],
  "sideEffects": false,
  "license": "MIT",
  "repository": {
    "type": "git",
    "url": "https://github.com/YOUR_USERNAME/YOUR_REPO.git"
  },
  "homepage": "https://github.com/YOUR_USERNAME/YOUR_REPO",
  "bugs": {
    "url": "https://github.com/YOUR_USERNAME/YOUR_REPO/issues"
  },
  "keywords": [
    "coupon",
    "promo",
    "discount",
    "promotion-engine",
    "typescript",
    "bun"
  ],
  "publishConfig": {
    "access": "public"
  }
}
```

Without `files`, npm may publish your tests, source maps, configs, screenshots, or secrets.

---

# 3. Build everything

From monorepo root:

```bash
bun run build
```

Then verify:

```bash
packages/core/dist
packages/adapters/dist
packages/studio/dist
packages/memory/dist
```

must all exist.

---

# 4. Login to npm

Create account:

[npmjs.com](https://www.npmjs.com?utm_source=chatgpt.com)

Then:

```bash
npm login
```

OR:

```bash
bunx npm login
```

Bun supports npm auth and registry publishing directly. ([Bun][1])

---

# 5. Verify package names are available

Critical step people skip.

Check:

```bash
npm view @promo/core
```

If package exists:

* rename it
* or use your own scope

Example:

```json
"name": "@dhruv-promo/core"
```

Generic scopes are often already taken.

---

# 6. Dry-run publish FIRST

Inside each package:

```bash
cd packages/core

bun publish --dry-run
```

This shows exactly what gets published. ([Bun][1])

Check for:

* unwanted files
* missing dist
* missing README
* huge package size

Do this for ALL packages.

---

# 7. Publish order matters

You cannot publish adapters before core.

Correct order:

```txt
1. @promo/core
2. @promo/memory
3. @promo/adapters
4. @promo/studio
```

Because dependencies must already exist on npm.

---

# 8. Publish commands

## Core

```bash
cd packages/core

bun publish --access public
```

---

## Memory

```bash
cd packages/memory

bun publish --access public
```

---

## Adapters

```bash
cd packages/adapters

bun publish --access public
```

---

## Studio

```bash
cd packages/studio

bun publish --access public
```

Scoped public packages often require explicit `--access public`. ([Bun][1])

---

# 9. If publish fails with 403

Usually one of these:

## Package name already exists

Fix:

```json
"name": "@your-scope/core"
```

---

## Same version already published

You MUST bump version.

```bash
npm version patch
```

Example:

```txt
1.0.0 → 1.0.1
```

---

## Missing npm permissions

Ensure:

* logged into correct npm account
* correct scope ownership

---

# 10. Test install immediately after publish

THIS is the step most developers skip.

Create fresh test app:

```bash
mkdir test-app
cd test-app

bun init
```

Install:

```bash
bun add @promo/core
```

Then test:

```ts
import { validateCoupon } from '@promo/core'
```

If imports fail, your exports/build is broken.

---

# 11. Add monorepo publishing automation

You should NOT manually publish forever.

Add:

```bash
bun add -D @changesets/cli
```

Initialize:

```bash
bunx changeset init
```

Then release flow becomes:

```bash
bunx changeset
bunx changeset version
bun run build
bunx changeset publish
```

This is the standard monorepo release workflow now.

---

# 12. Add GitHub Actions CI/CD

Create:

```txt
.github/workflows/publish.yml
```

Basic flow:

```yaml
name: Publish Packages

on:
  push:
    tags:
      - 'v*'

jobs:
  publish:
    runs-on: ubuntu-latest

    permissions:
      contents: read
      id-token: write

    steps:
      - uses: actions/checkout@v4

      - uses: oven-sh/setup-bun@v2

      - run: bun install
      - run: bun run build
      - run: bun test

      - run: bunx changeset publish
        env:
          NPM_TOKEN: ${{ secrets.NPM_TOKEN }}
```

---

# 13. Add npm token

On npm:

* Account Settings
* Access Tokens
* Generate Automation Token

Then GitHub:

```txt
Repo → Settings → Secrets → Actions
```

Add:

```txt
NPM_TOKEN
```

---

# 14. Use provenance publishing

More important now due to npm supply-chain attacks.

```bash
npm publish --provenance
```

or CI-based publishing.

npm has been pushing stronger package verification and staged security flows recently. ([Reddit][2])

---

# 15. Final production checklist

Before public launch:

## Required

* README screenshots
* LICENSE
* examples folder
* CI passing
* tests passing
* exports verified
* no workspace:* leaks
* no private env files

---

## Strongly Recommended

* benchmark section
* migration guide
* changelog
* Discord/community
* example repos

---

# 16. Biggest risk remaining

[Likely] Your biggest remaining issue is not publishing.

It’s ecosystem compatibility.

You built heavily around Bun. That is fine.

But many companies still trust:

* Node.js runtime
* pnpm
* npm CLI

more than Bun runtime in production due to compatibility and stability concerns discussed widely in the ecosystem. ([Reddit][3])

So your package should:

* RUN on Node
* INSTALL with npm/pnpm/yarn
* not require Bun runtime

Bun-compatible is good.

Bun-only would shrink adoption dramatically.

---

Official Bun publish docs:

[Bun publish documentation](https://bun.sh/docs/pm/cli/publish?utm_source=chatgpt.com)

Official npm registry docs:

[npm Registry docs](https://docs.npmjs.com/using-npm/registry.html/?utm_source=chatgpt.com)

[1]: https://bun.sh/docs/pm/cli/publish?utm_source=chatgpt.com "bun publish - Bun"
[2]: https://www.reddit.com/r/cybersecurity/comments/1tjwe4j/npm_registry_sets_stage_for_more_secure_package/?utm_source=chatgpt.com "Npm registry sets stage for more secure package publishing"
[3]: https://www.reddit.com/r/bun/comments/1snjxyf/bun_is_not_stable_enough_for_production_nor/?utm_source=chatgpt.com "Bun is not stable enough for production nor faster than node in production - a crude investigation into memory leaks"
