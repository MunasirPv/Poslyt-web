import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";

const root = process.cwd();
const output = path.join(root, "dist");
const siteKey = (process.env.TURNSTILE_SITE_KEY || "").trim();
const invalidKey =
  !siteKey ||
  siteKey.includes("REPLACE") ||
  siteKey.includes("TURNSTILE") ||
  siteKey.startsWith("1x") ||
  siteKey.startsWith("2x") ||
  siteKey.startsWith("3x");

if (invalidKey) {
  throw new Error(
    "TURNSTILE_SITE_KEY must be a production Cloudflare Turnstile site key. Test and placeholder keys are rejected.",
  );
}

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });

const rootFiles = [
  "index.html",
  "pos.html",
  "admin.html",
  "demo.html",
  "privacy-policy.html",
  "terms.html",
  "favicon.svg",
  "robots.txt",
  "sitemap.xml",
  "app-ads.txt",
];

const pageDirectories = ["in", "ae", "features", "resources"];

await Promise.all(rootFiles.map((file) => cp(path.join(root, file), path.join(output, file))));
await Promise.all(pageDirectories.map((directory) => cp(path.join(root, directory), path.join(output, directory), { recursive: true })));
await cp(path.join(root, "assets"), path.join(output, "assets"), { recursive: true });

const configPath = path.join(output, "assets/js/config.js");
const config = await readFile(configPath, "utf8");
await writeFile(configPath, config.replace("__TURNSTILE_SITE_KEY__", siteKey));

console.log("Built production static site in dist with a configured Turnstile widget.");
