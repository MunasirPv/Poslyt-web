import { access, readFile, readdir } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";

const ignoredDirectories = new Set([".git", "dist", "node_modules", "test-results"]);

async function htmlFiles(directory = ".") {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map(async (entry) => {
    if (entry.isDirectory() && !ignoredDirectories.has(entry.name)) return htmlFiles(join(directory, entry.name));
    if (entry.isFile() && entry.name.endsWith(".html")) return [join(directory, entry.name)];
    return [];
  }));
  return nested.flat();
}

async function exists(path) {
  try { await access(path); return true; } catch { return false; }
}

async function resolveTarget(file, target) {
  const clean = target.split("#")[0].split("?")[0];
  const base = clean.startsWith("/") ? resolve(`.${clean}`) : resolve(dirname(file), clean);
  for (const candidate of [base, `${base}.html`, join(base, "index.html")]) {
    if (await exists(candidate)) return true;
  }
  return false;
}

const files = await htmlFiles();
const missing = [];
for (const file of files) {
  const html = await readFile(file, "utf8");
  for (const match of html.matchAll(/(href|src|srcset)="([^"]+)"/g)) {
    const targets = match[1] === "srcset"
      ? match[2].split(",").map((value) => value.trim().split(/\s+/)[0])
      : [match[2]];
    for (const target of targets) {
      if (!target || /^(?:https?:|mailto:|tel:|data:|#)/.test(target)) continue;
      if (!(await resolveTarget(file, target))) missing.push(`${relative(".", file)}: ${target}`);
    }
  }
}
if (missing.length) {
  console.error(`Missing local references:\n${missing.join("\n")}`);
  process.exit(1);
}
console.log(`Checked local references across ${files.length} HTML files.`);
