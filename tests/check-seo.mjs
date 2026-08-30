import { readFile, readdir } from "node:fs/promises";
import { join, relative } from "node:path";

const ignoredDirectories = new Set([".git", "dist", "node_modules", "test-results"]);
async function htmlFiles(directory = ".") {
  const entries = await readdir(directory, { withFileTypes: true });
  return (await Promise.all(entries.map(async (entry) => {
    if (entry.isDirectory() && !ignoredDirectories.has(entry.name)) return htmlFiles(join(directory, entry.name));
    return entry.isFile() && entry.name.endsWith(".html") ? [join(directory, entry.name)] : [];
  }))).flat();
}

const files = await htmlFiles();
const failures = [];
const titles = new Map();
const canonicals = new Map();
const indexableCanonicals = new Set();

for (const file of files) {
  const name = relative(".", file);
  const html = await readFile(file, "utf8");
  const title = html.match(/<title>([^<]+)<\/title>/i)?.[1]?.trim();
  const description = html.match(/<meta name="description" content="([^"]+)"/i)?.[1]?.trim();
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/i)?.[1]?.trim();
  const noindex = /<meta name="robots" content="[^"]*noindex/i.test(html);
  const h1Count = (html.match(/<h1(?:\s|>)/gi) || []).length;

  if (!title) failures.push(`${name}: missing title`);
  if (!description) failures.push(`${name}: missing meta description`);
  if (!canonical) failures.push(`${name}: missing canonical`);
  if (h1Count !== 1) failures.push(`${name}: expected one H1, found ${h1Count}`);
  if (!noindex) {
    if (!/<meta property="og:title"/i.test(html) || !/<meta property="og:description"/i.test(html) || !/<meta property="og:url"/i.test(html) || !/<meta property="og:image"/i.test(html)) failures.push(`${name}: incomplete Open Graph metadata`);
    if (canonical) indexableCanonicals.add(canonical);
  }
  for (const image of html.matchAll(/<img\b([^>]*)>/gi)) {
    if (!/\bwidth="\d+"/.test(image[1]) || !/\bheight="\d+"/.test(image[1])) failures.push(`${name}: image is missing explicit dimensions`);
  }
  for (const script of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi)) {
    try { JSON.parse(script[1]); } catch { failures.push(`${name}: invalid JSON-LD`); }
  }
  if (title) {
    if (titles.has(title)) failures.push(`${name}: duplicate title also used by ${titles.get(title)}`);
    titles.set(title, name);
  }
  if (canonical) {
    if (canonicals.has(canonical)) failures.push(`${name}: duplicate canonical also used by ${canonicals.get(canonical)}`);
    canonicals.set(canonical, name);
  }
}

const sitemap = await readFile("sitemap.xml", "utf8");
const sitemapURLs = new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]));
for (const canonical of indexableCanonicals) {
  if (!sitemapURLs.has(canonical)) failures.push(`sitemap.xml: missing indexable canonical ${canonical}`);
}
for (const url of sitemapURLs) {
  if (!indexableCanonicals.has(url)) failures.push(`sitemap.xml: URL is missing or noindex ${url}`);
}

const alternates = ["pos.html", "in/restaurant-pos.html", "ae/restaurant-pos.html"];
const expectedHreflang = new Map([["en-IN", "https://www.poslyt.online/in/restaurant-pos"], ["en-AE", "https://www.poslyt.online/ae/restaurant-pos"], ["x-default", "https://www.poslyt.online/pos"]]);
for (const file of alternates) {
  const html = await readFile(file, "utf8");
  for (const [language, url] of expectedHreflang) {
    if (!html.includes(`hreflang="${language}" href="${url}"`)) failures.push(`${file}: missing reciprocal ${language} hreflang`);
  }
}

if (failures.length) {
  console.error(`SEO checks failed:\n${failures.join("\n")}`);
  process.exit(1);
}
console.log(`Validated SEO metadata, schema, sitemap, images, and hreflang across ${files.length} HTML files.`);
