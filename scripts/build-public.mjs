import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { cp, mkdir, readFile, readdir, rm, symlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const configPath = path.join(repoRoot, "config", "burj-public.json");
const config = JSON.parse(await readFile(configPath, "utf8"));
const buildRoot = path.join(repoRoot, ".burj-public-build");
const outputRoot = path.join(repoRoot, "out");

const exists = async (target) => {
  try {
    await readFile(target);
    return true;
  } catch {
    try {
      await readdir(target);
      return true;
    } catch {
      return false;
    }
  }
};

const copyEntry = async (relativePath, { optional = false } = {}) => {
  const source = path.join(repoRoot, relativePath);
  const destination = path.join(buildRoot, relativePath);

  if (!(await exists(source))) {
    if (optional) return;
    throw new Error(`Public build boundary entry is missing: ${relativePath}`);
  }

  await mkdir(path.dirname(destination), { recursive: true });
  await cp(source, destination, { recursive: true });
};

const runGit = (args) => {
  try {
    return execFileSync("git", args, { cwd: repoRoot, encoding: "utf8" }).trim();
  } catch {
    return "unknown";
  }
};

const sha256 = (value) => crypto.createHash("sha256").update(value).digest("hex");

const walkFiles = async (root, relative = "") => {
  const entries = await readdir(path.join(root, relative), { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const entryRelative = path.join(relative, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walkFiles(root, entryRelative)));
    } else if (entry.isFile()) {
      files.push(entryRelative);
    }
  }

  return files;
};

const artifactFingerprint = async () => {
  const files = (await walkFiles(outputRoot)).sort();
  const records = [];

  for (const relative of files) {
    if (relative === "burj-public-manifest.json") continue;
    const contents = await readFile(path.join(outputRoot, relative));
    records.push(`${relative}\0${sha256(contents)}`);
  }

  return sha256(records.join("\n"));
};

await rm(buildRoot, { recursive: true, force: true });
await rm(outputRoot, { recursive: true, force: true });
await mkdir(buildRoot, { recursive: true });

for (const relativePath of config.allowed_source_roots) {
  await copyEntry(relativePath, { optional: relativePath === "public" });
}

for (const relativePath of config.support_files) {
  await copyEntry(relativePath);
}

await copyEntry(config.public_next_config);
const publicLayoutSource = path.join(repoRoot, config.public_layout);
if (!(await exists(publicLayoutSource))) {
  throw new Error(`Public build layout is missing: ${config.public_layout}`);
}
await rm(path.join(buildRoot, "config"), { recursive: true, force: true });
await mkdir(path.join(buildRoot, "node_modules"), { recursive: true });
await rm(path.join(buildRoot, "node_modules"), { recursive: true, force: true });
await symlink(path.join(repoRoot, "node_modules"), path.join(buildRoot, "node_modules"), "junction");
await rm(path.join(buildRoot, "config"), { recursive: true, force: true });
await cp(publicLayoutSource, path.join(buildRoot, "app", "layout.tsx"));
await cp(
  path.join(repoRoot, "config", "next.config.public.mjs"),
  path.join(buildRoot, "next.config.mjs")
);

const nextBinary = path.join(repoRoot, "node_modules", ".bin", "next");
if (!(await exists(nextBinary))) {
  throw new Error("Next.js is not installed. Run npm install before building the public artifact.");
}

execFileSync(nextBinary, ["build"], {
  cwd: buildRoot,
  stdio: "inherit",
  env: {
    ...process.env,
    NEXT_TELEMETRY_DISABLED: "1",
  },
});

await cp(path.join(buildRoot, "out"), outputRoot, { recursive: true });

const worktreeStatus = runGit(["status", "--short"])
  .split("\n")
  .map((line) => line.trim())
  .filter(Boolean);

const manifest = {
  schema_version: 1,
  project_id: config.project_id,
  phenotype: config.phenotype,
  manifestation_role: config.manifestation_role,
  source_of_truth: config.source_of_truth,
  source_commit: process.env.GITHUB_SHA || runGit(["rev-parse", "HEAD"]),
  source_worktree_dirty: worktreeStatus.length > 0,
  source_worktree_status: worktreeStatus,
  build_mode: config.build_mode,
  build_runner: process.env.GITHUB_ACTIONS === "true" ? "github-actions" : "local",
  node_version: process.version,
  package_lock_sha256: sha256(await readFile(path.join(repoRoot, "package-lock.json"))),
  github_run_id: process.env.GITHUB_RUN_ID || null,
  artifact_fingerprint: await artifactFingerprint(),
  deployment: {
    cpanel: false,
    dns: false,
    mail: false,
    production_cutover: false,
  },
};

await writeFile(
  path.join(outputRoot, "burj-public-manifest.json"),
  `${JSON.stringify(manifest, null, 2)}\n`,
  "utf8"
);

console.log(`Public Burj artifact created at ${outputRoot}`);
console.log(`Source commit: ${manifest.source_commit}`);
console.log(`Artifact fingerprint: ${manifest.artifact_fingerprint}`);
