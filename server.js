import { messages } from "./messaging.js";
import { existsSync, readFileSync, watchFile } from "node:fs";
import { parseEnv } from "node:util";
function readConfig() {
  return {
    ...(existsSync(".env") ? parseEnv(readFileSync(".env", "utf8")) : {}),
    ...process.env,
  };
}
const config = readConfig();
import express from "express";
import mongoose from "mongoose";
import PDFDocument from "pdfkit";
import routes from "./routes.json" with { type: "json" };
import data from "./resume.json" with { type: "json" };
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
const app = express();
export default app;
const standalone =
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url);
const Portfolio = mongoose.model(
  "Portfolio",
  new mongoose.Schema({ _id: String, published: Boolean, snapshot: Object }),
);
let cv = data;
const url = config.MONGODB_URI;
if (url) {
  await mongoose.connect(url, { serverSelectionTimeoutMS: 4000 });
  if (process.argv.includes("--import")) {
    await Portfolio.replaceOne(
      { _id: "sachin" },
      { _id: "sachin", published: true, snapshot: data },
      { upsert: true },
    );
    await mongoose.disconnect();
    console.log("Published resume.json");
    process.exit(0);
  }
  const record = await Portfolio.findOne({
    _id: "sachin",
    published: true,
  }).lean();
  if (record) cv = record.snapshot;
} else if (process.argv.includes("--import"))
  throw Error("Specify MONGODB_URI to import");
app.disable("x-powered-by");
let inbox = messages(config);
// Local updates replace the review queue so a change of recipient cannot
// reroute a previously approved message.
if (standalone && (!config.HOST || config.HOST === "127.0.0.1")) {
  watchFile(".env", { persistent: false, interval: 900 }, () => {
    try {
      inbox = messages(readConfig());
    } catch {
      inbox = messages({});
    }
  });
}
app.use("/api/messages", (req, res, next) => inbox(req, res, next));
app.get("/api/v1/portfolio", (req, res) => res.json(cv));
app.get("/api/v1/projects/:slug", (req, res) =>
  Object.hasOwn(cv.projects, req.params.slug)
    ? res.json(cv.projects[req.params.slug])
    : res.sendStatus(404),
);
app.get("/api/resume/:role.pdf", (req, res) => {
  const key = req.params.role;
  if (!Object.hasOwn(cv.variants, key)) return res.sendStatus(404);
  const v = cv.variants[key],
    doc = new PDFDocument({
      size: "A4",
      margin: 42,
      info: { Title: cv.name + " - " + v.title },
    });
  res
    .type("pdf")
    .set(
      "Content-Disposition",
      'inline; filename="Sachin-Kumar-' + key + '.pdf"',
    );
  doc.pipe(res);
  const line = (text, size = 10, bold = false) =>
    doc
      .font(bold ? "Helvetica-Bold" : "Helvetica")
      .fontSize(size)
      .fillColor("#172033")
      .text(text, { lineGap: 2 });
  function heading(text) {
    doc.moveDown(0.75);
    doc
      .font("Helvetica-Bold")
      .fontSize(12)
      .fillColor("#244b87")
      .text(text.toUpperCase());
    doc.moveDown(0.35);
  }
  line(cv.name, 24, true);
  line(v.title, 13);
  doc.moveDown(0.25);
  for (const url of Object.values(cv.links))
    doc.fontSize(10).fillColor("#244b87").text(url, { link: url });
  for (const [field, value] of Object.entries(data.contact)) {
    doc
      .fontSize(10)
      .fillColor("#244b87")
      .text(value, {
        link:
          field === "email"
            ? "mailto:" + value
            : "tel:" + value.replace(/\s/g, ""),
      });
  }
  heading("Profile");
  line(v.summary, 11);
  heading("Selected projects");
  for (const slug of v.projectOrder) {
    const p = cv.projects[slug];
    line(p.name + "   /   " + p.date, 12, true);
    for (const field of v.bulletOrder) line("•  " + p[field], 10.5);
    line(p.stack.join(" · "), 9, true);
    doc.moveDown(0.6);
  }
  heading("Education");
  for (const e of cv.education) {
    line(e.school, 11, true);
    line(e.results?.join("   /   ") || e.program + "   /   CGPA " + e.cgpa);
  }
  heading("Training");
  for (const t of cv.training) line(t.name + " · " + t.issuer + " · " + t.date);
  heading("Achievements");
  line(cv.achievements.join("   /   "));
  doc.end();
});
app.use("/api", (req, res) => res.sendStatus(404));
app.use(express.static("dist", { redirect: false, index: false }));
app.get(
  Object.keys(routes).filter((path) => path !== "/404"),
  (req, res) => {
    const key = req.path.replace(/\/$/, "");
    res.sendFile(resolve("dist", key ? key.slice(1) + ".html" : "index.html"));
  },
);
app.use((req, res) => res.status(404).sendFile(resolve("dist/404.html")));
if (standalone)
  app.listen(process.env.PORT || 4100, process.env.HOST || "127.0.0.1", () =>
    console.log("Portfolio API ready", url ? "MongoDB" : "local snapshot"),
  );
