import {
  cpSync,
  unlinkSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
} from "node:fs";
import { build } from "vite";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import routes from "./routes.json" with { type: "json" };
import profile from "./resume.json" with { type: "json" };
const domain = process.env.SITE_URL || "https://sachinsharmaa07.vercel.app";
const base = new URL(domain.includes("://") ? domain : "https://" + domain)
  .origin;
// Only copy assets needed by the site. The photo used to design the avatar stays local.
cpSync("public", "dist", {
  recursive: true,
  filter: (source) =>
    !/(?:sachin\.webp|dusk\.webp|\.ktx2|basis_transcoder\.(js|wasm)|\.DS_Store)$/.test(
      source,
    ),
});
const template = readFileSync("dist/index.html", "utf8");
const escape = (s) =>
  s.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
const fileName = ".portfolio-ssr-" + process.pid + ".mjs";
const output = await build({
  configFile: false,
  logLevel: "error",
  build: {
    ssr: "src/static.ts",
    write: false,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
writeFileSync(fileName, output.output[0].code);
try {
  const { Content, Books, NotFound } = await import("./" + fileName);
  const render = (component, props) =>
    renderToStaticMarkup(React.createElement(component, props));
  const sections = {
    "/about": "About",
    "/skills": "Skills",
    "/projects": "Projects",
    "/contact": "Contact",
  };
  for (const [path, [title, desc]] of Object.entries(routes)) {
    const missing = path === "/404";
    const url = escape(base + path);
    const info = {
      "@context": "https://schema.org",
      "@type": "Person",
      name: profile.name,
      jobTitle: "Software Engineer",
      sameAs: Object.values(profile.links),
      url: base + "/",
      image: base + "/studio-avatar.webp",
    };
    const head = `
 <meta property="og:title" content="${escape(title)}"/>
 <meta property="og:description" content="${escape(desc)}"/>
 <meta property="og:image" content="${escape(base)}/social.jpg"/>
 <meta property="og:image:alt" content="Sachin Kumar’s night studio"/>
 ${missing ? "" : `<link rel="canonical" href="${url}"/><meta property="og:url" content="${url}"/>`}
 ${
   path === "/"
     ? `<link rel="preload" as="image" href="/preview.webp" fetchpriority="high"/>
 <script type="application/ld+json">${JSON.stringify(info).replaceAll("<", "\\u003c")}</script>`
     : ""
 }`;
    let html = template
      .replace(/<title>.*?<\/title>/, `<title>${escape(title)}</title>`)
      .replace(
        /<meta\s+name="description"[^>]*>/,
        `<meta name="description" content="${escape(desc)}"/>`,
      )
      .replace("</head>", head + "</head>");
    if (missing) html = html.replace("index,follow", "noindex");
    const body = missing
      ? render(NotFound)
      : path.startsWith("/cv")
        ? render(Content, {
            section: "Safari",
            variant: path === "/cv" ? "sde" : "devops",
          })
        : sections[path]
          ? render(Content, { section: sections[path] })
          : path === "/books"
            ? render(Books)
            : `<main class="firstPaint"><div class="intro"><span>FULL-STACK &amp; DEVOPS</span><h1>Sachin <i>Kumar</i></h1><a class="view" href="/desktop">Open iMac</a></div><div class="top"><a href="/" class="brand" aria-label="Sachin Kumar home">S<i>K</i><em>.</em></a><div></div><a class="view" href="/cv">View CV</a></div><nav class="dock" aria-label="Portfolio"><a href="/about">About</a><a href="/projects">Projects</a><a href="/skills">Skills</a><a href="/contact">Contact</a></nav></main>`;
    const nav = Object.entries(routes)
      .filter(([p]) => p !== "/404")
      .map(
        ([p, [label]]) => `<a href="${p}">${escape(label.split(" | ")[0])}</a>`,
      )
      .join(" ");
    html = html.replace(
      '<div id="root"></div>',
      `<div id="root">${body}<noscript><nav class="noScript">${nav}</nav></noscript></div>`,
    );
    const file = path === "/" ? "index" : path.slice(1);
    mkdirSync("dist/cv", { recursive: true });
    writeFileSync("dist/" + file + ".html", html);
  }
} finally {
  unlinkSync(fileName);
}
const urls = Object.keys(routes).filter((path) => path !== "/404");
writeFileSync(
  "dist/robots.txt",
  "User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: " +
    base +
    "/sitemap.xml\n",
);
writeFileSync(
  "dist/sitemap.xml",
  '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    urls.map((p) => "<url><loc>" + escape(base + p) + "</loc></url>").join("") +
    "</urlset>",
);
