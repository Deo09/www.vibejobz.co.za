// build-jobs.mjs
// Generates one static page per qualifying job (/jobs/<slug>/index.html)
// plus sitemap-jobs.xml. Needs Node 18+, no dependencies.
// Reads the `job_pages` view in Supabase, so the qualifying rules live in the database.

import { mkdir, writeFile, rm } from "node:fs/promises";

const SITE = "https://www.vibejobz.co.za";
const SUPABASE_URL =
  process.env.SUPABASE_URL || "https://rcnfuxykvnvrzxmfdrdz.supabase.co";
const KEY = process.env.SUPABASE_ANON_KEY;

if (!KEY) {
  console.error("Missing SUPABASE_ANON_KEY environment variable");
  process.exit(1);
}

const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const isHttp = (u) => typeof u === "string" && /^https?:\/\//i.test(u);

const fmtDate = (d) =>
  new Date(d).toLocaleDateString("en-ZA", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

async function fetchAll() {
  const rows = [];
  const size = 500;
  for (let from = 0; ; from += size) {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/job_pages?select=*&order=posted_at.desc`,
      {
        headers: {
          apikey: KEY,
          Authorization: `Bearer ${KEY}`,
          "Range-Unit": "items",
          Range: `${from}-${from + size - 1}`,
        },
      }
    );
    if (!res.ok) throw new Error(`Supabase ${res.status}: ${await res.text()}`);
    const batch = await res.json();
    rows.push(...batch);
    if (batch.length < size) break;
  }
  return rows;
}

function page(j) {
  const place = j.location || j.province || "South Africa";
  const title = `${j.title} at ${j.company} in ${place} | VibeJobz`;
  const desc = String(j.description).replace(/\s+/g, " ").trim().slice(0, 150);
  const url = `${SITE}/jobs/${j.slug}/`;
  const jsonld = JSON.stringify(j.jsonld).replace(/</g, "\\u003c");
  const paragraphs = String(j.description)
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${esc(p)}</p>`)
    .join("\n");
  const logo = isHttp(j.logo_url)
    ? `<img src="${esc(j.logo_url)}" alt="${esc(j.company)} logo" loading="lazy">`
    : "";
  const apply = isHttp(j.url)
    ? `<a class="btn" href="${esc(j.url)}" target="_blank" rel="noopener nofollow">Apply now</a>`
    : "";
  const tags = [j.job_type, place, `Posted ${fmtDate(j.posted_at)}`]
    .filter(Boolean)
    .map((t) => `<span>${esc(t)}</span>`)
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
<script async src="https://www.googletagmanager.com/gtag/js?id=G-M30FJN5PRW"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-M30FJN5PRW');</script>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800&display=swap" rel="stylesheet">
<script type="application/ld+json">${jsonld}</script>
<style>
:root{--accent:#FF6B00;--text:#0f172a;--muted:#475569;--bg:#f8fafc;--card:#fff;--border:#e2e8f0}
@media(prefers-color-scheme:dark){:root{--text:#f1f5f9;--muted:#94a3b8;--bg:#0b1120;--card:#111a2e;--border:#1e293b}}
*{box-sizing:border-box}
body{margin:0;font-family:Inter,system-ui,sans-serif;background:var(--bg);color:var(--text);line-height:1.6}
header{padding:14px 20px;border-bottom:1px solid var(--border);background:var(--card)}
header a{color:var(--accent);font-weight:800;font-size:20px;text-decoration:none}
main{max-width:760px;margin:24px auto;padding:0 16px}
article{background:var(--card);border:1px solid var(--border);border-radius:16px;padding:24px}
.top{display:flex;gap:14px;align-items:center}
.top img{width:56px;height:56px;border-radius:12px;object-fit:contain;border:1px solid var(--border);background:#fff}
h1{font-size:24px;line-height:1.25;margin:0 0 4px}
.co{color:var(--muted);margin:0}
.tags{display:flex;flex-wrap:wrap;gap:8px;margin:16px 0}
.tags span{font-size:13px;padding:4px 10px;border:1px solid var(--border);border-radius:8px}
.btn{display:inline-block;background:var(--accent);color:#fff;font-weight:700;padding:12px 24px;border-radius:12px;text-decoration:none;margin:8px 0 20px}
.desc p{margin:0 0 12px;overflow-wrap:anywhere}
footer{text-align:center;color:var(--muted);font-size:13px;padding:24px}
footer a{color:var(--accent)}
</style>
</head>
<body>
<header><a href="/">VibeJobz</a></header>
<main>
<article>
<div class="top">${logo}<div><h1>${esc(j.title)}</h1><p class="co">${esc(j.company)}</p></div></div>
<div class="tags">${tags}</div>
${apply}
<div class="desc">
${paragraphs}
</div>
${apply}
</article>
</main>
<footer><a href="/">See more jobs on VibeJobz</a></footer>
</body>
</html>`;
}

const rows = await fetchAll();

// Safety: never wipe the live job pages because of an empty or failed read.
if (rows.length === 0) {
  throw new Error("job_pages returned 0 rows. Stopping so the previous deploy stays live.");
}

await rm("jobs", { recursive: true, force: true });

for (const j of rows) {
  if (!j.slug || !j.jsonld) continue;
  await mkdir(`jobs/${j.slug}`, { recursive: true });
  await writeFile(`jobs/${j.slug}/index.html`, page(j));
}

const urls = rows
  .filter((j) => j.slug && j.jsonld)
  .map(
    (j) =>
      `  <url><loc>${SITE}/jobs/${j.slug}/</loc><lastmod>${new Date(j.posted_at)
        .toISOString()
        .slice(0, 10)}</lastmod></url>`
  )
  .join("\n");

await writeFile(
  "sitemap-jobs.xml",
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
);

console.log(`Generated ${rows.length} job pages and sitemap-jobs.xml`);
