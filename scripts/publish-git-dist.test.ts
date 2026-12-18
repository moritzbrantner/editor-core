import { describe, expect, test } from "bun:test";

import {
  distBranch,
  distManifest,
  exportSpecifiers,
  exportTargets,
  gitDependencySpecifier,
  githubRepository,
} from "./publish-git-dist.ts";

const commit = "1".repeat(40);
const source = {
  name: "@scope/editor-thing",
  version: "0.1.0",
  repository: { type: "git", url: "git+https://github.com/owner/editor-thing.git" },
  main: "./dist/index.js",
  types: "./dist/index.d.ts",
  exports: {
    ".": { types: "./dist/index.d.ts", import: "./dist/index.js" },
    "./react": { types: "./dist/react.d.ts", import: "./dist/react.js" },
    "./styles.css": "./dist/styles.css",
    "./icons/*": "./dist/icons/*.js",
  },
  scripts: { build: "tsup", prepare: "bun ./scripts/prepare-git-install.ts", postinstall: "x" },
  dependencies: { "@scope/core": `github:owner/core#${commit}` },
  devDependencies: { typescript: "6.0.3" },
  peerDependencies: { react: "^19.0.0" },
  peerDependenciesMeta: { react: { optional: true } },
};

describe("distManifest", () => {
  test("drops scripts and devDependencies and keeps the install contract", () => {
    const published = distManifest(source);
    expect(published.scripts).toBeUndefined();
    expect(published.devDependencies).toBeUndefined();
    expect(published.exports).toEqual(source.exports);
    expect(published.types).toBe(source.types);
    expect(published.main).toBe(source.main);
    expect(published.dependencies).toEqual(source.dependencies);
    expect(published.peerDependencies).toEqual(source.peerDependencies);
    expect(published.peerDependenciesMeta).toEqual(source.peerDependenciesMeta);
    expect(source.scripts.prepare).toBeDefined();
  });

  test("rejects dependencies that only resolve inside the source workspace", () => {
    for (const specifier of ["workspace:*", "catalog:", "link:../core", "file:../core"]) {
      expect(() => distManifest({ ...source, dependencies: { "@scope/core": specifier } })).toThrow(
        /cannot be installed from Git/u,
      );
    }
  });
});

test("names the distribution branch after the unscoped package", () => {
  expect(distBranch("@moenarch/editor-core")).toBe("dist/editor-core");
  expect(distBranch("graph-editor")).toBe("dist/graph-editor");
});

test("reads the GitHub repository from every common repository spelling", () => {
  for (const repository of [
    "git+https://github.com/owner/editor-thing.git",
    "https://github.com/owner/editor-thing",
    "git@github.com:owner/editor-thing.git",
    "github:owner/editor-thing",
    "owner/editor-thing",
    { url: "git+https://github.com/owner/editor-thing.git" },
  ]) {
    expect(githubRepository(repository)).toBe("owner/editor-thing");
  }
  expect(() => githubRepository("https://gitlab.com/owner/editor-thing.git")).toThrow();
  expect(() => githubRepository(undefined)).toThrow();
});

test("pins distribution dependencies to exact commits", () => {
  expect(gitDependencySpecifier("owner/editor-thing", commit)).toBe(
    `github:owner/editor-thing#${commit}`,
  );
  expect(() => gitDependencySpecifier("owner/editor-thing", "main")).toThrow();
});

test("lists every export target and import specifier", () => {
  expect(exportTargets(source)).toEqual([
    "./dist/icons/",
    "./dist/index.d.ts",
    "./dist/index.js",
    "./dist/react.d.ts",
    "./dist/react.js",
    "./dist/styles.css",
  ]);
  expect(exportSpecifiers(source)).toEqual([
    "@scope/editor-thing",
    "@scope/editor-thing/react",
    "@scope/editor-thing/styles.css",
  ]);
  expect(exportSpecifiers({ name: "plain", version: "1.0.0", exports: "./index.js" })).toEqual([
    "plain",
  ]);
});
