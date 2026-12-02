// Renders the eight standing heads of a sprite variant, enlarged, to a PNG (for looking at painted-on things).
const { chromium } = require("playwright") , fs = require("fs"), path = require("path"), http = require("http");
const ROOT = path.resolve(__dirname, "../../dist/stadium");
const out = process.argv[2], rcs = JSON.parse(process.argv[3]), base = process.argv[4] || "fan";
(async () => {
  const types = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".mp3": "audio/mpeg" };
  const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { "content-type": types[path.extname(p)] ?? "application/octet-stream" }); r.end(b); } }); });
  await new Promise((res) => srv.listen(0, res));
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 664 } });
  await p.goto(`http://127.0.0.1:${srv.address().port}/local.html?noopening&mute&noswoop&3d=0`);
  await p.waitForFunction(() => window.__scene && window.__scene.bank && window.__scene.bank.ready(), null, { timeout: 240000 });
  const url = await p.evaluate(([rcs, base]) => {
    const sc = window.__scene, Z = 8, W = 30, H = 34, cv = document.createElement("canvas");
    cv.width = 8 * W * Z; cv.height = rcs.length * H * Z * 2;
    const c = cv.getContext("2d"); c.imageSmoothingEnabled = false; c.fillStyle = "#3c3f4a"; c.fillRect(0, 0, cv.width, cv.height);
    rcs.forEach((rc, i) => {
      const key = sc.bank.variant(base, rc);
      const rot = sc.textures.get(key + "-rot").getSourceImage(), walk = sc.textures.get(key + "-walk").getSourceImage();
      for (let d = 0; d < 8; d++) { c.drawImage(rot, d * 88 + 29, 8, W, H, d * W * Z, i * 2 * H * Z, W * Z, H * Z); c.drawImage(walk, 3 * 88 + 29, d * 88 + 8, W, H, d * W * Z, (i * 2 + 1) * H * Z, W * Z, H * Z); }
    });
    return cv.toDataURL("image/png");
  }, [rcs, base]);
  fs.writeFileSync(out, Buffer.from(url.split(",")[1], "base64"));
  await b.close(); srv.close();
})();
