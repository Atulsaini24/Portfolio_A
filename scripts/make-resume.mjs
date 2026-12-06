// Renders scripts/resume.html to public/resume.pdf (one A4 page). The site's resume buttons appear once that file exists.
// Run: npm i -D playwright && npx playwright install chromium && node scripts/make-resume.mjs
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const at = (p) => fileURLToPath(new URL(p, import.meta.url));
const font = readFileSync(at("../node_modules/@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-standard-normal.woff2")).toString("base64");
const html = readFileSync(at("./resume.html"), "utf8").replace("__FONT__", `data:font/woff2;base64,${font}`);

const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || undefined });
const page = await browser.newPage();
await page.setContent(html, { waitUntil: "load" });
await page.evaluate(() => document.fonts.ready);
const overflow = await page.evaluate(() => document.body.scrollHeight > document.body.clientHeight + 2);
if (overflow) console.warn("Warning: the resume is longer than one page. Trim something in scripts/resume.html.");
await page.pdf({ path: at("../public/resume.pdf"), format: "A4", printBackground: true, preferCSSPageSize: true });
await browser.close();
console.log("Wrote public/resume.pdf");
