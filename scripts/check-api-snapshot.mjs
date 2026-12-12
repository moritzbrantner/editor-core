import { execFile } from "node:child_process";
import { readFile, readdir, rm, writeFile } from "node:fs/promises";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const distDir = join(rootDir, "dist");
const reportPath = join(rootDir, "docs", "api-report.md");
const write = process.argv.includes("--write");
const execFileAsync = promisify(execFile);

const files = (await readdir(distDir)).filter((file) => file.endsWith(".d.ts"));

// Shared chunks carry content hashes (e.g. `session-8PKn9dHz.d.ts`) that change
// whenever the bundler or its dependencies change, without any public API change.
// Replace them with a stable placeholder so the report only tracks declarations.
const chunkHashes = files
  .map((file) => /^.+-([A-Za-z0-9_-]{8})\.d\.ts$/.exec(file)?.[1])
  .filter((hash) => hash !== undefined);
const stableChunkNames = (text) =>
  chunkHashes.reduce((result, hash) => result.replaceAll(`-${hash}.`, "-[hash]."), text);

const sections = (
  await Promise.all(
    files.map(async (file) => {
      const name = stableChunkNames(file);
      const content = stableChunkNames(await readFile(join(distDir, file), "utf8")).trim();
      return { name, text: [`## ${name}`, "```ts", content, "```"].join("\n") };
    }),
  )
)
  .sort((left, right) => left.name.localeCompare(right.name) || left.text.localeCompare(right.text))
  .map((section) => section.text);

const report = await formatMarkdown(
  [
    "# API Report",
    "",
    "Generated from the public declaration files in `dist`. Run `bun run api:update` after intentional API changes.",
    "",
    "Review API-report diffs as release inputs: changed exported names, changed option shapes, changed defaults, and removed types should be reflected in `CHANGELOG.md`. While the package is in `0.x`, classify public API changes as patch or minor changes according to the semver policy in the changelog.",
    "",
    ...sections,
    "",
  ].join("\n"),
);

if (write) {
  await writeFile(reportPath, report);
  process.stdout.write(`Updated ${reportPath}\n`);
} else {
  const existing = await readFile(reportPath, "utf8").catch(() => null);
  if (existing !== report) {
    process.stderr.write(
      "API report is out of date. Run `bun run api:update` and review docs/api-report.md.\n",
    );
    process.exitCode = 1;
  }
}

async function formatMarkdown(markdown) {
  const tempDir = await mkdtemp(join(tmpdir(), "editor-core-api-report-"));
  const tempPath = join(tempDir, "api-report.md");
  try {
    await writeFile(tempPath, markdown);
    await execFileAsync(join(rootDir, "node_modules", ".bin", "oxfmt"), [tempPath]);
    return readFile(tempPath, "utf8");
  } finally {
    await rm(tempDir, { force: true, recursive: true });
  }
}
