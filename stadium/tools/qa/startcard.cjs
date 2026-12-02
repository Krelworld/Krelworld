// A picture of the start card on a phone-sized screen (the first thing the owner reads).  node tools/qa/startcard.cjs out.png
const { chromium, devices } = require("playwright"), fs = require("fs"), path = require("path"), http = require("http");
const ROOT = path.resolve(__dirname, "../../dist/stadium");
(async () => {
  const types = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".mp3": "audio/mpeg" };
  const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { "content-type": types[path.extname(p)] ?? "application/octet-stream" }); r.end(b); } }); });
  await new Promise((res) => srv.listen(0, res));
  const b = await chromium.launch(), ctx = await b.newContext({ ...devices["iPhone 13"], deviceScaleFactor: 2 }), p = await ctx.newPage();
  await p.goto(`http://127.0.0.1:${srv.address().port}/local.html?noopening&mute&noswoop&3d=1&seed=qa-card`);
  await p.waitForFunction(() => window.__scene, null, { timeout: 240000 });
  await p.waitForTimeout(2500);
  await p.screenshot({ path: process.argv[2] });
  await b.close(); srv.close();
})();
