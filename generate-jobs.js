// generate-jobs.js
// Builds one crawlable page per job (with JobPosting JSON-LD), a /jobs/ hub page and sitemap.xml.
// Needs Node 18+, no dependencies.   Run:  node generate-jobs.js
//
// Env vars:
//   SUPABASE_URL        https://xxxx.supabase.co
//   SUPABASE_ANON_KEY   public anon key (RLS must allow public SELECT on the jobs table)
// Optional:
//   JOBS_TABLE (default "jobs"), JOBS_ORDER_BY (e.g. "created_at.desc"), SITE_URL, OUT_DIR,
//   VALID_DAYS (default 30, used when a job has no closing date), JOBS_FILE (local JSON for testing)

const fs = require('fs');
const crypto = require('crypto');
const path = require('path');

const SITE = (process.env.SITE_URL || 'https://www.vibejobz.co.za').replace(/\/$/, '');
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_ANON_KEY;
const TABLE = process.env.JOBS_TABLE || 'jobs';
const ORDER_BY = process.env.JOBS_ORDER_BY || '';
const OUT = process.env.OUT_DIR || 'site-output';
const VALID_DAYS = Number(process.env.VALID_DAYS || 30);

const { ARTICLES } = require('./generate-articles.js');
const STATIC_PAGES = ['/', '/jobs/', '/articles/', '/about.html', '/contact.html', '/privacy-policy.html', '/terms.html'];
const EMPLOYMENT = {
  'full-time': 'FULL_TIME', 'part-time': 'PART_TIME', contract: 'CONTRACTOR',
  internship: 'INTERN', learnership: 'OTHER', remote: 'FULL_TIME',
};

const esc = s => String(s ?? '').replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slugify = s => String(s).toLowerCase().normalize('NFKD')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70);
const toHtml = t => String(t).split(/\r?\n\s*\r?\n/)
  .map(p => `<p>${esc(p.trim()).replace(/\r?\n/g, '<br>')}</p>`).join('');
const day = d => d.toISOString().slice(0, 10);

async function loadJobs() {
  if (process.env.JOBS_FILE) return JSON.parse(fs.readFileSync(process.env.JOBS_FILE, 'utf8'));
  if (!SUPABASE_URL || !SUPABASE_KEY) throw new Error('Set SUPABASE_URL and SUPABASE_ANON_KEY');
  const q = 'select=*' + (ORDER_BY ? `&order=${ORDER_BY}` : '');
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${TABLE}?${q}`, {
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
  });
  if (!res.ok) throw new Error(`Supabase ${res.status}: ${await res.text()}`);
  return res.json();
}

function normalise(r) {
  const posted = new Date(r.created_at || r.posted_at || r.date_posted || Date.now());
  const closing = r.expires_at || r.closing_date || r.deadline;
  const valid = closing ? new Date(closing) : new Date(posted.getTime() + VALID_DAYS * 864e5);
  return {
    id: r.id, title: r.title, company: r.company,
    province: r.province || '', city: r.city || r.location || '',
    type: r.job_type || '', salary: r.salary || '',
    remote: r.remote === true || r.remote === 'true',
    description: r.description || '', applyUrl: r.url || r.apply_url || '',
    posted, valid,
    slug: slugify(`${r.title} ${r.company}`) + '-' + slugify(r.id),
  };
}

function jsonLd(j, url) {
  const ld = {
    '@context': 'https://schema.org', '@type': 'JobPosting',
    title: j.title, description: toHtml(j.description),
    datePosted: day(j.posted), validThrough: j.valid.toISOString(),
    employmentType: EMPLOYMENT[j.type.toLowerCase()] || 'OTHER',
    hiringOrganization: { '@type': 'Organization', name: j.company },
    identifier: { '@type': 'PropertyValue', name: j.company, value: String(j.id) },
    directApply: false, url,
  };
  if (j.remote) {
    ld.jobLocationType = 'TELECOMMUTE';
    ld.applicantLocationRequirements = { '@type': 'Country', name: 'South Africa' };
  } else {
    ld.jobLocation = { '@type': 'Place', address: {
      '@type': 'PostalAddress', addressLocality: j.city || undefined,
      addressRegion: j.province || undefined, addressCountry: 'ZA' } };
  }
  return JSON.stringify(ld).replace(/</g, '\\u003c');
}

const CSS = `:root{--bg:#fff;--fg:#1a1a1a;--mut:#666;--card:#f6f6f6;--brand:#FF6B00}
@media(prefers-color-scheme:dark){:root{--bg:#121212;--fg:#eee;--mut:#aaa;--card:#1e1e1e}}
*{box-sizing:border-box}body{margin:0;font:16px/1.6 system-ui,Segoe UI,Arial,sans-serif;background:var(--bg);color:var(--fg)}
main{max-width:760px;margin:0 auto;padding:20px 16px 60px}a{color:var(--brand)}
.top{padding:14px 16px;border-bottom:1px solid var(--card);font-weight:800}.top a{text-decoration:none}
.meta{color:var(--mut);margin:0 0 20px}.btn{display:inline-block;background:var(--brand);color:#fff;
padding:12px 22px;border-radius:10px;font-weight:700;text-decoration:none;margin:16px 0}
ul.list{list-style:none;padding:0}ul.list li{background:var(--card);border-radius:10px;padding:12px 14px;margin:10px 0}`;

function layout({ title, desc, canonical, body, head = '' }) {
  return `<!DOCTYPE html>
<html lang="en-ZA"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${canonical}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${canonical}"><meta property="og:type" content="website">
<style>${CSS}</style>${head}</head><body>
<div class="top"><a href="/">VibeJobz<span style="color:var(--brand)">ZA</span></a></div>
<main>${body}</main></body></html>`;
}

function jobPage(j) {
  const url = `${SITE}/jobs/${j.slug}/`;
  const where = j.remote ? 'Remote (South Africa)' : [j.city, j.province].filter(Boolean).join(', ');
  const meta = [j.company, where, j.type, j.salary].filter(Boolean).map(esc).join(' · ');
  const plain = j.description.replace(/\s+/g, ' ').trim().slice(0, 155);
  const apply = j.applyUrl
    ? `<a class="btn" href="${esc(j.applyUrl)}" target="_blank" rel="nofollow noopener">Apply now</a>` : '';
  return layout({
    title: `${j.title} at ${j.company}${where ? ' – ' + where : ''} | VibeJobz`,
    desc: plain || `${j.title} at ${j.company}`, canonical: url,
    head: `<script type="application/ld+json">${jsonLd(j, url)}</script>`,
    body: `<h1>${esc(j.title)}</h1><p class="meta">${meta}</p>${toHtml(j.description)}${apply}
<p><a href="/jobs/">&larr; All jobs</a> · <a href="/">Home</a></p>`,
  });
}

function hubPage(jobs) {
  const items = jobs.map(j => `<li><a href="/jobs/${j.slug}/"><strong>${esc(j.title)}</strong></a><br>
<span class="meta">${[j.company, j.remote ? 'Remote' : j.province].filter(Boolean).map(esc).join(' · ')}</span></li>`).join('\n');
  return layout({
    title: 'Latest Free Job Vacancies in South Africa | VibeJobz',
    desc: 'Browse the latest verified job vacancies, learnerships and opportunities across South Africa.',
    canonical: `${SITE}/jobs/`,
    body: `<h1>Latest Job Vacancies</h1><ul class="list">${items || '<li>No open vacancies right now.</li>'}</ul>`,
  });
}

function sitemap(jobs) {
  const urls = [
    ...STATIC_PAGES.map(p => `<url><loc>${SITE}${p}</loc></url>`),
    ...ARTICLES.map(a => `<url><loc>${SITE}/articles/${a.slug}/</loc><lastmod>${a.date}</lastmod></url>`),
    ...jobs.map(j => `<url><loc>${SITE}/jobs/${j.slug}/</loc><lastmod>${day(j.posted)}</lastmod></url>`),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}

(async () => {
  const rows = await loadJobs();
  const now = new Date();
  const jobs = rows.map(normalise).filter(j => {
    if (!j.title || !j.company || !j.description) { console.warn(`Skipped ${j.id}: needs title, company, description`); return false; }
    if (j.valid < now) { console.log(`Expired, no page: ${j.title}`); return false; }
    if (j.description.length < 150) console.warn(`Short description (${j.description.length} chars): ${j.title} – add more detail for better results`);
    return true;
  }).sort((a, b) => b.posted - a.posted);

  const jobsDir = path.join(OUT, 'jobs');
  fs.rmSync(jobsDir, { recursive: true, force: true });
  const urlList = [];
  for (const j of jobs) {
    const dir = path.join(jobsDir, j.slug);
    fs.mkdirSync(dir, { recursive: true });
    const html = jobPage(j);
    fs.writeFileSync(path.join(dir, 'index.html'), html);
    urlList.push({ url: `${SITE}/jobs/${j.slug}/`, hash: crypto.createHash('md5').update(html).digest('hex') });
  }
  // Used by notify-google.js to tell Google which job pages are new, changed or removed
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'job-urls.json'), JSON.stringify(urlList, null, 1));
  fs.mkdirSync(jobsDir, { recursive: true });
  fs.writeFileSync(path.join(jobsDir, 'index.html'), hubPage(jobs));
  fs.writeFileSync(path.join(OUT, 'sitemap.xml'), sitemap(jobs));
  console.log(`Done: ${jobs.length} job pages -> ${OUT}/jobs/, sitemap -> ${OUT}/sitemap.xml`);
})().catch(e => { console.error(e.message); process.exit(1); });
