import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const config = JSON.parse(
  await readFile(path.join(repoRoot, "config", "burj-public.json"), "utf8")
);
const outputRoot = path.join(repoRoot, "out");

const entries = await readdir(outputRoot, { withFileTypes: true });
const entryNames = entries.map((entry) => entry.name).sort();
const unexpectedEntries = entryNames.filter(
  (entry) => !config.allowed_artifact_entries.includes(entry)
);

if (unexpectedEntries.length > 0) {
  throw new Error(
    `Public artifact contains unexpected top-level entries: ${unexpectedEntries.join(", ")}`
  );
}

for (const required of ["index.html", "404.html", "_next", "burj-public-manifest.json"]) {
  if (!entryNames.includes(required)) {
    throw new Error(`Public artifact is missing required entry: ${required}`);
  }
}

const html = await readFile(path.join(outputRoot, "index.html"), "utf8");
if (!/<title>Burj \| Tower of Trade<\/title>/i.test(html)) {
  throw new Error("Public artifact does not contain the expected Burj title.");
}

const inspectableFiles = [];
const walk = async (relative = "") => {
  const current = path.join(outputRoot, relative);
  const children = await readdir(current, { withFileTypes: true });

  for (const child of children) {
    const childRelative = path.join(relative, child.name);
    if (child.isDirectory()) {
      await walk(childRelative);
    } else if (/\.(html|js|css|json)$/i.test(child.name)) {
      inspectableFiles.push(childRelative);
    }
  }
};
await walk();

for (const relative of inspectableFiles) {
  const contents = await readFile(path.join(outputRoot, relative), "utf8");
  for (const term of config.forbidden_artifact_terms) {
    if (contents.toLowerCase().includes(term.toLowerCase())) {
      throw new Error(`Forbidden public-boundary term "${term}" found in ${relative}`);
    }
  }
}

console.log(`Public artifact boundary PASS: ${entryNames.join(", ")}`);
