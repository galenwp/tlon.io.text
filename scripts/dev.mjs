import { createServer } from "node:http";
import { readFile, stat, watch } from "node:fs/promises";
import { extname, join, resolve } from "node:path";
import { spawn } from "node:child_process";

const root = resolve(import.meta.dirname, "..");
const port = Number(process.env.PORT || 4173);

function build() {
  return new Promise((resolveBuild, rejectBuild) => {
    const child = spawn(process.execPath, ["scripts/build.mjs"], { cwd: root, stdio: "inherit" });
    child.once("exit", (code) => code === 0 ? resolveBuild() : rejectBuild(new Error("Build failed")));
  });
}

await build();
for (const file of ["content.md", "logo.svg", "on-book.jpg", "style.css", "typewriter.js", "scripts/build.mjs", "diatype/ABCDiatypeMono-Regular-Trial.woff2", "diatype/ABCDiatypeMono-RegularItalic-Trial.woff2", "diatype/ABCDiatypeMono-Bold-Trial.woff2"]) {
  (async () => {
    for await (const _ of watch(join(root, file))) {
      try { await build(); } catch {}
    }
  })();
}

const types = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".svg": "image/svg+xml", ".jpg": "image/jpeg" };
createServer(async (request, response) => {
  const pathname = request.url === "/" ? "/index.html" : request.url.split("?")[0];
  const file = join(root, "dist", pathname);
  try {
    if (!(await stat(file)).isFile()) throw new Error("Not found");
    response.writeHead(200, { "content-type": types[extname(file)] || "application/octet-stream" });
    response.end(await readFile(file));
  } catch {
    response.writeHead(404).end("Not found");
  }
}).listen(port, "127.0.0.1", () => console.log(`Local: http://127.0.0.1:${port}`));
