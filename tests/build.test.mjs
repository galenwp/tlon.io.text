import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";

test("build produces the complete static page", async () => {
  const result = spawnSync(process.execPath, ["scripts/build.mjs"], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  const html = await readFile("dist/index.html", "utf8");
  assert.match(html, /id="tagline">Keep your life\. Change your model\.<\/span>/);
  assert.equal((html.match(/class="feature"/g) || []).length, 3);
  assert.doesNotMatch(html, /class="number"/);
  assert.match(html, />Apple <span/);
  assert.match(html, /window\.TLON_TAGLINES/);
  assert.match(html, /<svg class="logo"[^>]+>/);
  assert.match(html, /fill="currentColor"/);
  assert.match(html, /class="hero-image" src="\/on-book\.jpg"/);
  assert.match(html, /class="features-intro"><strong>[^<]+<\/strong>/);
  assert.match(html, /class="feature-copy"><p>/);
  assert.match(html, /apps\.apple\.com/);
  assert.match(html, /play\.google\.com/);
});
