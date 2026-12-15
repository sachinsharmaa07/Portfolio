import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import routes from "./routes.json" with { type: "json" };
import app from "./api/index.js";

test("Built pages have unique metadata and working internal links", async (t) => {
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  const base = "http://127.0.0.1:" + server.address().port;
  const paths = new Set([
    "/sitemap.xml",
    "/robots.txt",
    "/social.jpg",
    "/preview.webp",
    "/studio-avatar.webp",
    "/api/v1/portfolio",
    "/api/messages/config",
    "/joan/light1.webp",
    "/joan/light2.webp",
    "/joan/light3.webp",
  ]);
  const titles = new Set(),
    descriptions = new Set();
  for (const [key, [title, desc]] of Object.entries(routes)) {
    const missing = key === "/404";
    const response = await fetch(
      base + (missing ? "/missing/portfolio-test" : key),
    );
    assert.equal(response.status, missing ? 404 : 200, key);
    const html = await response.text();
    assert.ok(
      html.includes("<title>" + title.replaceAll("&", "&amp;") + "</title>"),
      key,
    );
    assert.ok(
      html.includes(
        'name="description" content="' + desc.replaceAll("&", "&amp;") + '"',
      ),
      key,
    );
    assert.ok(!titles.has(title) && !descriptions.has(desc), key);
    titles.add(title);
    descriptions.add(desc);
    if (missing) assert.match(html, /content="noindex"/);
    else assert.match(html, /rel="canonical"/);
    if (key === "/contact" || key.startsWith("/cv")) {
      assert.match(html, /href="tel:\+\d+"/);
      assert.match(html, /href="mailto:[^"]+@/);
      assert.ok(html.includes("© " + new Date().getFullYear()));
    }
    for (const [, link] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      if (link.startsWith("#"))
        assert.ok(html.includes('id="' + link.slice(1) + '"'), link);
      if (link.startsWith("/")) paths.add(link);
    }
  }
  for (const path of paths) {
    const r = await fetch(base + path);
    assert.equal(r.status, 200, path);
    if (path.endsWith(".pdf"))
      assert.match(r.headers.get("content-type"), /application\/pdf/);
    await r.arrayBuffer();
  }
  for (const path of [
    "/api/nonexistent",
    "/api/resume/invalid.pdf",
    "/sachin.webp",
  ])
    assert.equal((await fetch(base + path)).status, 404, path);
});
