import { access, readFile, readdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";

const files = (await readdir(".")).filter((name) => name.endsWith(".html"));
const missing = [];
for (const file of files) {
  const html = await readFile(file, "utf8");
  for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const target = match[1];
    if (/^(?:https?:|mailto:|tel:|#)/.test(target)) continue;
    const path = resolve(dirname(file), target.split("#")[0].split("?")[0]);
    try { await access(path); } catch { missing.push(`${file}: ${target}`); }
  }
}
if (missing.length) {
  console.error(`Missing local references:\n${missing.join("\n")}`);
  process.exit(1);
}
console.log(`Checked local references across ${files.length} HTML files.`);
