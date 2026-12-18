# Releases

`@moenarch/editor-core` is not published to npm for now. Versions already on npm stay there and are
not unpublished; there is no publish workflow and no npm token or trusted-publisher setup.

## Consuming

Consumers pin a distribution commit from the `dist/editor-core` branch
(`github:moritzbrantner/editor-core#<dist-commit-sha>`); see "Installing from git" in the README.

## Distribution commits

`bun run dist:git` builds and packs the package, then turns the tarball contents into a commit on
`dist/editor-core` (`scripts/publish-git-dist.ts`):

- The manifest drops `scripts` (including `prepare`) and `devDependencies`; `exports`, `types`,
  `main`, dependencies and peer dependencies stay. Dependencies that only resolve in a workspace
  (`workspace:`, `catalog:`, `link:`, `file:`) fail the run.
- The new commit's parent is the previous branch tip, so the branch only fast-forwards. When the
  packed contents are unchanged, the previous commit is kept and nothing is pushed.
- Before pushing, the commit is installed into a scratch consumer as a `git+file://` dependency
  with `--ignore-scripts` and without trusting it; every `main`/`types`/`exports` target must
  exist, and every export must resolve and import under Node (peer dependencies installed).
- `target/git-dist/git-dist.json` records the source commit, distribution commit, parent and the
  `github:` specifier.

The `Package distribution` workflow runs `bun run dist:git --push` on every push to `main` (and on
manual dispatch from `main`); pull requests only prepare and verify the commit. Without `--push`
the script never writes to the remote.

Sibling single-package repositories reuse the same path: copy `scripts/publish-git-dist.ts`, its
test and `.github/workflows/package-dist.yml` verbatim and add the `dist:git` script. Everything
package-specific comes from `package.json` (`name` for the branch, `repository` for the `github:`
specifier, `exports` and `peerDependencies` for verification).

## Source-commit installs

Installing a source commit still works for trusted dependencies: list it in `trustedDependencies`,
so bun runs the package's `prepare` script:

```json
{
  "dependencies": {
    "@moenarch/editor-core": "git+https://github.com/moritzbrantner/editor-core.git#<commit-sha>"
  },
  "trustedDependencies": ["@moenarch/editor-core"]
}
```

`scripts/prepare-git-install.ts` builds `dist` only when the package sits below `node_modules`; in a
normal checkout it does nothing. `bun run verify:git-install` installs the current pushed commit in
a scratch consumer and checks every export target, and CI runs it in package validation.

## Changes and versions

- Record notable changes in `CHANGELOG.md` under `Unreleased`, calling out every breaking change.
- A commit on `main` is the release. Bump `package.json`'s version only when consumers benefit from
  a named version; while the package is `0.x`, breaking changes may land in minor versions.
- Update `docs/api-report.md` (`bun run api:update`) for intentional public type changes and
  `docs/performance-baselines.json` only for verified benchmark changes.
- `bun run release:report` compares exports, the export map, packed files and per-entrypoint
  gzip/declaration sizes against `docs/release-baseline.json` and writes
  `test-results/release-report/release-report.{json,md}` (CI keeps them as artifacts of the
  performance job). Added exports are only reported; removed exports, changed or removed
  export-map entries, and size growth beyond the budget (5% and 512 bytes by default, set in the
  baseline's `budget`) fail. After an intentional change run `bun run release:baseline` and
  note it in `CHANGELOG.md`.

Run the release gate before merging public package changes:

```sh
bun install --frozen-lockfile
bun run verify:release
```

## Clean-consumer fixtures

`bun run test:consumers` builds and packs the package, then installs the tarball into fresh
temporary apps from `fixtures/clean-consumers/` (no workspace or sibling aliases) and runs each
fixture's `check` script:

| Fixture          | Proves                                                                                                    |
| ---------------- | --------------------------------------------------------------------------------------------------------- |
| `core-node`      | Every non-React subpath imports under Node with React and the JSX runtime blocked and no DOM              |
| `react-library`  | A TypeScript React library compiles against the packed types and renders a controlled editor              |
| `vite-react`     | Vite builds a client bundle and SSR-renders a controlled editor                                           |
| `next`           | Next.js App Router builds and prerenders a server page using core entrypoints with a client editor island |
| `tauri-frontend` | The Tauri (frontend-only) Vite build bundles a session-backed editor for the WebView targets              |

Before each check a dependency assertion fails on a second copy of `@moenarch/editor-core` (or of
the UI package) anywhere in the tree and on npm-reported invalid or missing peers of either.
Install, build and check output is kept in `test-results/clean-consumers/<fixture>.log`, which CI
uploads when the job fails. Useful flags: `--only next,core-node`, `--tarball <candidate.tgz>`
to check an existing release candidate, `--keep` to keep the temporary apps.
