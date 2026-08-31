import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { marked } from "marked";

const root = resolve(import.meta.dirname, "..");
const source = await readFile(resolve(root, "content.md"), "utf8");
const escapeHtml = (value) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

function readContent(markdown) {
  const match = markdown.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) throw new Error("content.md needs a frontmatter block");
  const meta = {};
  let list = null;
  for (const line of match[1].split("\n")) {
    const item = line.match(/^\s+-\s+(.+)$/);
    if (item && list) {
      meta[list].push(item[1]);
      continue;
    }
    const separator = line.indexOf(":");
    if (separator === -1) continue;
    const key = line.slice(0, separator).trim();
    const value = line.slice(separator + 1).trim();
    if (value) {
      meta[key] = value;
      list = null;
    } else {
      meta[key] = [];
      list = key;
    }
  }
  const body = match[2].trim();
  const firstFeature = body.search(/^## /m);
  if (firstFeature === -1) throw new Error("content.md needs feature callouts");
  const introduction = body.slice(0, firstFeature).trim();
  const sections = body.slice(firstFeature).trim().split(/\n(?=## )/).map((section) => {
    const [heading, ...body] = section.trim().split("\n");
    return { heading: heading.replace(/^## /, ""), body: body.join("\n").trim() };
  });
  return { meta, introduction, sections };
}

const { meta, introduction, sections } = readContent(source);
for (const field of ["title", "taglines", "iphone_url", "android_url", "features_intro"]) {
  if (!meta[field]) throw new Error(`Missing frontmatter field: ${field}`);
}
if (!Array.isArray(meta.taglines) || meta.taglines.length === 0) throw new Error("Add at least one tagline");
if (!introduction) throw new Error("Add opening copy before the feature callouts");
if (sections.length !== 3) throw new Error("content.md must contain exactly three feature callouts");

const features = sections.map(({ heading, body }) => `
        <article class="feature">
          <h2>${marked.parseInline(heading)}</h2>
          <div class="feature-copy">${marked.parse(body)}</div>
        </article>`).join("");

const taglines = JSON.stringify(meta.taglines).replaceAll("<", "\\u003c");
const introductionHtml = marked.parse(introduction);
const description = introductionHtml.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="description" content="${escapeHtml(description)}">
    <title>${escapeHtml(meta.title)} — ${escapeHtml(meta.taglines[0])}</title>
    <link rel="stylesheet" href="/style.css">
  </head>
  <body>
    <main>
      <header class="hero">
        <svg class="logo" viewBox="0 0 160 160" role="img" aria-label="Tlon logo">
          <path fill="currentColor" d="M155 0H5a5 5 0 0 0-5 5v32.5a5 5 0 0 0 5 5h45c5.523 0 10 4.477 10 10v26.25a8.75 8.75 0 1 1-17.5 0V60a5 5 0 0 0-5-5H5a5 5 0 0 0-5 5v90c0 5.523 4.477 10 10 10h140c5.523 0 10-4.477 10-10V60a5 5 0 0 0-5-5h-32.5a5 5 0 0 0-5 5v18.75a8.75 8.75 0 0 1-17.5 0V52.5c0-5.523 4.477-10 10-10h45a5 5 0 0 0 5-5V5a5 5 0 0 0-5-5Z"/>
        </svg>
        <p class="wordmark">${escapeHtml(meta.title)}</p>
        <h1><span id="tagline">${escapeHtml(meta.taglines[0])}</span><span class="cursor" aria-hidden="true">█</span></h1>
        <div class="description">${introductionHtml}</div>
        <nav aria-label="Download Tlon Messenger">
          <a href="${escapeHtml(meta.iphone_url)}">Apple <span aria-hidden="true">↗</span></a>
          <a href="${escapeHtml(meta.android_url)}">Android <span aria-hidden="true">↗</span></a>
        </nav>
        <img class="hero-image" src="/on-book.jpg" alt="Tlon Messenger open on a phone resting on a book">
      </header>
      <section class="features" aria-label="Features">
        <p class="features-intro"><strong>${escapeHtml(meta.features_intro)}</strong></p>${features}
      </section>
      <footer>
        <a href="mailto:support@tlon.io">Contact</a>
      </footer>
    </main>
    <script>window.TLON_TAGLINES = ${taglines};</script>
    <script src="/typewriter.js"></script>
  </body>
</html>
`;

await mkdir(resolve(root, "dist"), { recursive: true });
await mkdir(resolve(root, "dist/fonts"), { recursive: true });
await Promise.all([
  writeFile(resolve(root, "dist/index.html"), html),
  writeFile(resolve(root, "dist/style.css"), await readFile(resolve(root, "style.css"))),
  writeFile(resolve(root, "dist/typewriter.js"), await readFile(resolve(root, "typewriter.js"))),
  writeFile(resolve(root, "dist/icon.svg"), await readFile(resolve(root, "logo.svg"))),
  writeFile(resolve(root, "dist/on-book.jpg"), await readFile(resolve(root, "on-book.jpg"))),
  writeFile(resolve(root, "dist/fonts/ABCDiatypeMono-Regular-Trial.woff2"), await readFile(resolve(root, "diatype/ABCDiatypeMono-Regular-Trial.woff2"))),
  writeFile(resolve(root, "dist/fonts/ABCDiatypeMono-RegularItalic-Trial.woff2"), await readFile(resolve(root, "diatype/ABCDiatypeMono-RegularItalic-Trial.woff2"))),
  writeFile(resolve(root, "dist/fonts/ABCDiatypeMono-Bold-Trial.woff2"), await readFile(resolve(root, "diatype/ABCDiatypeMono-Bold-Trial.woff2"))),
]);
console.log("Built dist/index.html");
