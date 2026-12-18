#!/usr/bin/env bun

// Publishes the verified npm tarball of this package as an installable Git distribution commit on
// the `dist/<unscoped package name>` branch.
//
// A consumer that pins a source commit has to build the package during install (`prepare`), which
// needs the package trusted and its devDependencies, and fails for transitive installs. A
// distribution commit instead holds exactly the packed package contents at its root, with a
// manifest that needs no install-time build: consumers pin `github:<owner>/<repo>#<dist commit>`.
//
// The distribution branch only fast-forwards: every new commit has the previous tip as its parent,
// and an unchanged package keeps its previous commit, so commits a consumer has pinned stay
// reachable. Before anything is pushed, the commit is installed into a scratch consumer as a
// `git+file://` dependency with scripts disabled, and every export must resolve and load.
//
// Reuse: the script reads everything package-specific from package.json (`name`, `repository`,
// `files`, `exports`, `peerDependencies`), so single-package repositories (ui, graph-editor, ...)
// copy this file and `scripts/publish-git-dist.test.ts` verbatim, add the `dist:git` script
// (`bun run build && bun scripts/publish-git-dist.ts`) and `.github/workflows/package-dist.yml`.
//
// Usage: bun scripts/publish-git-dist.ts [--push] [--remote origin] [--out target/git-dist]
// Writes <out>/<tarball> and <out>/git-dist.json (source commit -> distribution commit).

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export type PackageManifest = {
  name: string;
  version: string;
  repository?: string | { url?: string };
  main?: string;
  types?: string;
  exports?: unknown;
  scripts?: Record<string, string>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  optionalDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  [field: string]: unknown;
};

// Fields that only mean something in a source checkout. `scripts` goes as a whole: lifecycle
// scripts (`prepare`, `install`, ...) must not run in a consumer, and the other scripts call files
// and devDependencies the distribution tree does not contain.
const SOURCE_ONLY_FIELDS = ["scripts", "devDependencies"] as const;
const INSTALLED_DEPENDENCY_FIELDS = [
  "dependencies",
  "optionalDependencies",
  "peerDependencies",
] as const;
// Specifiers that only resolve inside the source workspace.
const WORKSPACE_SPECIFIER = /^(workspace|catalog|link|file):/u;
const RUNNABLE_TARGET = /\.(c|m)?js$/u;

export function distBranch(packageName: string) {
  return `dist/${packageName.replace(/^@[^/]+\//u, "")}`;
}

// `owner/repo` from package.json `repository`, as npm and GitHub spell it.
export function githubRepository(repository: PackageManifest["repository"]) {
  const url = typeof repository === "string" ? repository : repository?.url;
  const match = url?.match(
    /^(?:github:|(?:git\+)?https:\/\/github\.com\/|git@github\.com:)?([\w.-]+\/[\w.-]+?)(?:\.git)?$/u,
  );
  if (!match?.[1]) {
    throw new Error(`package.json repository must name a GitHub repository, got ${url}`);
  }
  return match[1];
}

export function gitDependencySpecifier(repository: string, commit: string) {
  if (!/^[0-9a-f]{40}$/u.test(commit)) {
    throw new Error(`Distribution dependency must be an exact commit, got ${commit}`);
  }
  return `github:${repository}#${commit}`;
}

// The manifest published on the distribution branch: installable from Git without building.
export function distManifest<T extends PackageManifest>(manifest: T) {
  const published = structuredClone(manifest);
  for (const field of SOURCE_ONLY_FIELDS) {
    delete published[field];
  }
  for (const field of INSTALLED_DEPENDENCY_FIELDS) {
    for (const [name, specifier] of Object.entries(published[field] ?? {})) {
      if (WORKSPACE_SPECIFIER.test(specifier)) {
        throw new Error(
          `${manifest.name} ${field}.${name} cannot be installed from Git: ${specifier}`,
        );
      }
    }
  }
  return published;
}

// Every file path named by `main`, `types` and `exports` (wildcard targets by directory).
export function exportTargets(manifest: PackageManifest) {
  const targets = new Set<string>();
  const collect = (value: unknown) => {
    if (typeof value === "string") {
      // A wildcard target must at least have its directory.
      const wildcard = value.indexOf("*");
      targets.add(wildcard === -1 ? value : value.slice(0, value.lastIndexOf("/", wildcard) + 1));
    } else if (value && typeof value === "object") {
      Object.values(value).forEach(collect);
    }
  };
  collect(manifest.main);
  collect(manifest.types);
  collect(manifest.exports);
  return [...targets].sort();
}

// The import specifiers a consumer can use: `name` plus every non-wildcard export subpath.
export function exportSpecifiers(manifest: PackageManifest) {
  const { exports, name } = manifest;
  if (!exports || typeof exports !== "object" || Array.isArray(exports)) {
    return [name];
  }
  const keys = Object.keys(exports);
  if (!keys.every((key) => key.startsWith("."))) {
    return [name];
  }
  return keys
    .filter((key) => !key.includes("*"))
    .map((key) => (key === "." ? name : `${name}/${key.slice(2)}`));
}

function missingTargets(manifest: PackageManifest, packageRoot: string) {
  return exportTargets(manifest).filter((target) => !existsSync(resolve(packageRoot, target)));
}

function main(argv: string[]) {
  const push = argv.includes("--push");
  const remote = option(argv, "--remote") ?? "origin";
  const root = fileURLToPath(new URL("../", import.meta.url));
  const outDirectory = resolve(root, option(argv, "--out") ?? "target/git-dist");
  const sourceCommit = git(root, ["rev-parse", "HEAD"]);
  const gitDir = git(root, ["rev-parse", "--absolute-git-dir"]);
  const scratch = mkdtempSync(join(tmpdir(), "git-dist-"));

  try {
    rmSync(outDirectory, { recursive: true, force: true });
    mkdirSync(outDirectory, { recursive: true });
    const packed = run(
      "bun",
      ["pm", "pack", "--quiet", "--ignore-scripts", "--destination", outDirectory],
      root,
    );
    const tarball = resolve(outDirectory, basename(packed.trim().split("\n").at(-1) ?? ""));
    run("tar", ["-xzf", tarball, "-C", scratch], root);
    const packageRoot = resolve(scratch, "package");
    const packedManifest: PackageManifest = JSON.parse(
      readFileSync(resolve(packageRoot, "package.json"), "utf8"),
    );
    const manifest = distManifest(packedManifest);
    writeFileSync(resolve(packageRoot, "package.json"), `${JSON.stringify(manifest, null, 2)}\n`);
    const missing = missingTargets(manifest, packageRoot);
    if (missing.length > 0) {
      throw new Error(
        `Packed package lacks export targets (build first?):\n- ${missing.join("\n- ")}`,
      );
    }

    const repository = githubRepository(manifest.repository);
    const branch = distBranch(manifest.name);
    const parent = fetchBranchTip(root, remote, branch);
    const env = {
      GIT_DIR: gitDir,
      GIT_INDEX_FILE: resolve(scratch, "index"),
      GIT_WORK_TREE: packageRoot,
    };
    git(packageRoot, ["add", "--all", "--force", "."], env);
    const tree = git(packageRoot, ["write-tree"], env);

    let commit = parent;
    const changed = !parent || git(root, ["rev-parse", `${parent}^{tree}`]) !== tree;
    if (changed) {
      const message = [
        `Publish ${manifest.name} ${manifest.version} from ${sourceCommit}`,
        "",
        `Source: https://github.com/${repository}/commit/${sourceCommit}`,
      ].join("\n");
      commit = git(root, ["commit-tree", tree, ...(parent ? ["-p", parent] : []), "-m", message], {
        GIT_AUTHOR_NAME: "github-actions[bot]",
        GIT_AUTHOR_EMAIL: "41898282+github-actions[bot]@users.noreply.github.com",
        GIT_COMMITTER_NAME: "github-actions[bot]",
        GIT_COMMITTER_EMAIL: "41898282+github-actions[bot]@users.noreply.github.com",
      });
    }
    if (!commit) {
      throw new Error(`No distribution commit for ${manifest.name}`);
    }

    verifyInstall(root, manifest, commit, scratch);
    if (changed && push) {
      git(root, ["push", remote, `${commit}:refs/heads/${branch}`]);
    }

    const entry = {
      name: manifest.name,
      version: manifest.version,
      branch,
      commit,
      parent,
      changed,
      pushed: changed && push,
      dependency: gitDependencySpecifier(repository, commit),
      tarball: basename(tarball),
    };
    const report = { schemaVersion: 1, source: sourceCommit, packages: [entry] };
    writeFileSync(resolve(outDirectory, "git-dist.json"), `${JSON.stringify(report, null, 2)}\n`);
    let state = "unchanged";
    if (changed) {
      state = push ? "published" : "prepared";
    }
    console.log(`${state.padEnd(10)} ${entry.name} -> ${entry.dependency}`);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

// Installs the distribution commit the way a consumer does, with scripts disabled and without
// trusting the package, then requires every export target to exist and every export to resolve.
function verifyInstall(root: string, manifest: PackageManifest, commit: string, scratch: string) {
  // bun clones a file:// dependency and only sees its branches. A scratch bare repository keeps
  // the source repository's refs untouched.
  const remote = resolve(scratch, "dist.git");
  git(scratch, ["init", "--quiet", "--bare", remote]);
  git(root, ["push", "--quiet", remote, `${commit}:refs/heads/dist`]);

  const consumer = resolve(scratch, "consumer");
  mkdirSync(consumer);
  writeFileSync(
    resolve(consumer, "package.json"),
    JSON.stringify({
      name: "git-dist-consumer",
      private: true,
      type: "module",
      // Optional peers are not installed automatically, and their exports need them to load.
      dependencies: {
        ...manifest.peerDependencies,
        [manifest.name]: `git+${pathToFileURL(remote).href}#${commit}`,
      },
    }),
  );
  // bun caches git dependencies by URL; a cache of its own avoids a stale clone.
  const env = { BUN_INSTALL_CACHE_DIR: resolve(scratch, "bun-cache") };
  run("bun", ["install", "--ignore-scripts", "--no-save"], consumer, env);

  const installed = resolve(consumer, "node_modules", manifest.name);
  const installedManifest: PackageManifest = JSON.parse(
    readFileSync(resolve(installed, "package.json"), "utf8"),
  );
  if (installedManifest.scripts || installedManifest.devDependencies) {
    throw new Error(
      `${manifest.name} distribution manifest still carries scripts or devDependencies`,
    );
  }
  const missing = missingTargets(installedManifest, installed);
  if (missing.length > 0) {
    throw new Error(`Export targets missing after a Git install:\n- ${missing.join("\n- ")}`);
  }

  const specifiers = exportSpecifiers(installedManifest);
  writeFileSync(
    resolve(consumer, "check-exports.mjs"),
    `for (const specifier of ${JSON.stringify(specifiers)}) {
  const url = import.meta.resolve(specifier);
  if (${RUNNABLE_TARGET}.test(url)) {
    await import(specifier);
  }
}
`,
  );
  run("node", ["check-exports.mjs"], consumer);
  console.log(`verified   ${commit} installs from Git; ${specifiers.length} exports resolve`);
}

function fetchBranchTip(root: string, remote: string, branch: string) {
  const listing = git(root, ["ls-remote", "--heads", remote, `refs/heads/${branch}`]);
  if (!listing) {
    return null;
  }
  const [tip] = listing.split(/\s+/u);
  if (!tip) {
    throw new Error(`Missing remote tip for ${branch}`);
  }
  git(root, ["fetch", "--no-tags", "--quiet", remote, `refs/heads/${branch}`]);
  if (git(root, ["rev-parse", "FETCH_HEAD"]) !== tip) {
    throw new Error(`${branch} moved while it was being fetched`);
  }
  return tip;
}

function option(argv: string[], name: string) {
  const index = argv.indexOf(name);
  if (index === -1) {
    return undefined;
  }
  const value = argv[index + 1];
  if (!value || value.startsWith("--")) {
    throw new Error(`${name} requires a value.`);
  }
  return value;
}

function git(cwd: string, args: string[], env: NodeJS.ProcessEnv = {}) {
  return run("git", args, cwd, env).trim();
}

function run(command: string, args: string[], cwd: string, env: NodeJS.ProcessEnv = {}) {
  const result = spawnSync(command, args, {
    cwd,
    timeout: 300_000,
    encoding: "utf8",
    env: { ...process.env, ...env },
  });
  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(" ")} failed:\n${result.stdout}\n${result.stderr}`);
  }
  return result.stdout;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2));
}
