// generate-articles.js
// Builds /articles/ (hub) and one crawlable page per article, each with Article + Breadcrumb JSON-LD.
// Needs Node 18+, no dependencies.   Run:  node generate-articles.js
// Also exports ARTICLES so generate-jobs.js can add them to sitemap.xml.

const fs = require('fs');
const path = require('path');

const SITE = (process.env.SITE_URL || 'https://www.vibejobz.co.za').replace(/\/$/, '');
const OUT = process.env.OUT_DIR || 'site-output';
const HERO = `${SITE}/vibejobz-hero.jpg`;

const NOTE = `<p class="note"><strong>Please note:</strong> admission rules change from year to year and differ between institutions. Use this guide to plan, then confirm the details on the official website of the university, college or funder you are applying to.</p>`;

const LEVELS = `<table>
<thead><tr><th>Your mark</th><th>Rating level (points)</th><th>Description</th></tr></thead>
<tbody>
<tr><td>80–100%</td><td>7</td><td>Outstanding achievement</td></tr>
<tr><td>70–79%</td><td>6</td><td>Meritorious achievement</td></tr>
<tr><td>60–69%</td><td>5</td><td>Substantial achievement</td></tr>
<tr><td>50–59%</td><td>4</td><td>Adequate achievement</td></tr>
<tr><td>40–49%</td><td>3</td><td>Moderate achievement</td></tr>
<tr><td>30–39%</td><td>2</td><td>Elementary achievement</td></tr>
<tr><td>0–29%</td><td>1</td><td>Not achieved</td></tr>
</tbody></table>`;

const ARTICLES = [
{
  slug: 'how-to-calculate-your-aps-score',
  date: '2026-12-04',
  title: 'How to Calculate Your APS Score: Step-by-Step Guide for South African Matrics',
  desc: 'Learn how to calculate your Admission Point Score (APS) from your matric marks, with the 1–7 points table, a worked example and why universities count it differently.',
  body: `
<p>If you are in Grade 11 or Grade 12 in South Africa, you have probably heard the term <strong>APS</strong> many times. APS stands for <strong>Admission Point Score</strong>. Universities and other institutions use it to turn your National Senior Certificate (NSC) percentages into one number so they can compare applicants. This guide shows you how to work out yours, step by step.</p>

<h2>Step 1: Convert each mark into a rating level</h2>
<p>Every subject percentage on your report is converted into a rating level from 1 to 7. That level is the number of points the subject can earn you.</p>
${LEVELS}

<h2>Step 2: Decide which subjects count</h2>
<p>This is where institutions differ. Many count your <strong>best six subjects and leave out Life Orientation</strong>. For example, the University of Pretoria describes its APS as based on six recognised 20-credit subjects, which gives a highest possible score of 42. Other institutions count Life Orientation, count all seven subjects, or treat Mathematical Literacy differently. Always check which method your institution uses.</p>

<h2>Step 3: Add up the points (worked example)</h2>
<p>Here is a learner with seven subjects, using the “six subjects, Life Orientation excluded” method:</p>
<table>
<thead><tr><th>Subject</th><th>Mark</th><th>Points</th><th>Counted?</th></tr></thead>
<tbody>
<tr><td>Home Language</td><td>68%</td><td>5</td><td>Yes</td></tr>
<tr><td>First Additional Language</td><td>72%</td><td>6</td><td>Yes</td></tr>
<tr><td>Mathematics</td><td>61%</td><td>5</td><td>Yes</td></tr>
<tr><td>Physical Sciences</td><td>58%</td><td>4</td><td>Yes</td></tr>
<tr><td>Life Sciences</td><td>66%</td><td>5</td><td>Yes</td></tr>
<tr><td>Geography</td><td>54%</td><td>4</td><td>Yes</td></tr>
<tr><td>Life Orientation</td><td>75%</td><td>6</td><td>No</td></tr>
</tbody></table>
<p>Total: 5 + 6 + 5 + 4 + 5 + 4 = <strong>29 out of 42</strong>.</p>

<h2>Why the same marks can give a different APS at different universities</h2>
<ul>
<li>Some institutions leave out Life Orientation, others include it.</li>
<li>Some count Mathematical Literacy at a lower value than Mathematics.</li>
<li>Some use their own points system instead of the standard 1–7 scale.</li>
<li>Some programmes give extra weight to certain subjects.</li>
</ul>
<p>That is why a general calculator gives you a good <em>estimate</em>, not a final answer.</p>

<h2>Your APS is only part of the story</h2>
<p>Reaching the minimum APS does not guarantee a place. Most programmes also set <strong>subject requirements</strong> (for example a minimum level in Mathematics or Physical Sciences), and some use extra selection such as the National Benchmark Tests, interviews or portfolios. Limited places mean the cut-off for a competitive programme is often higher than the published minimum.</p>

<h2>Common mistakes to avoid</h2>
<ul>
<li><strong>Using the wrong marks.</strong> Early applications are usually based on Grade 11 or Grade 12 preliminary marks. Final Grade 12 results are used to confirm your place.</li>
<li><strong>Counting Life Orientation when your institution does not.</strong> This can inflate your score by several points.</li>
<li><strong>Ignoring subject requirements.</strong> A high APS will not help if you miss the required Mathematics level.</li>
<li><strong>Relying on old information.</strong> Requirements are updated regularly, so use the current year’s prospectus.</li>
</ul>

<h2>Calculate yours in seconds</h2>
<p>The VibeJobz <strong>Advanced APS Calculator</strong> lets you enter your marks, switch between counting methods and see which degrees, diplomas and higher certificates you are likely to qualify for. It even has a “what if my mark changes?” slider so you can see how much one improved subject would help.</p>
${NOTE}`
},
{
  slug: 'what-is-a-good-aps-score-in-south-africa',
  date: '2026-12-04',
  title: 'What Is a Good APS Score in South Africa? Degrees, Diplomas and Higher Certificates',
  desc: 'What counts as a good APS score? A plain-English guide to typical APS ranges for degrees, diplomas and higher certificates, and what to do if your score is lower than you hoped.',
  body: `
<p>“What is a good APS?” is one of the most common questions matric learners ask. The honest answer is: <strong>it depends on what you want to study and where</strong>. A score that is excellent for one programme may fall short for another. Here is how to think about it.</p>

<h2>The maximum score</h2>
<p>On the common “best six subjects, Life Orientation excluded” method, the highest possible APS is <strong>42</strong> (six subjects at level 7). Some institutions use different methods with different maximums, so always check how your chosen institution calculates it.</p>

<h2>Rough ranges by qualification type</h2>
<p>These ranges are <strong>general guides only</strong>, not official cut-offs. Every institution and programme sets its own minimum, and it can change every year.</p>
<table>
<thead><tr><th>Qualification</th><th>Typical APS range</th><th>What it usually means</th></tr></thead>
<tbody>
<tr><td>Higher Certificate</td><td>Roughly high teens to low 20s</td><td>One-year entry-level qualification; can lead to a diploma</td></tr>
<tr><td>Diploma</td><td>Roughly low to high 20s</td><td>Practical, career-focused study, often at a university of technology</td></tr>
<tr><td>General Bachelor’s degree</td><td>Roughly high 20s to low 30s</td><td>Three- to four-year degree at a university</td></tr>
<tr><td>Highly competitive programmes</td><td>Often mid 30s and above</td><td>Programmes such as medicine, engineering, law and actuarial science, usually with extra selection</td></tr>
</tbody></table>

<h2>Subjects matter as much as the total</h2>
<p>Two learners with the same APS can get different outcomes. Engineering, science, accounting and many commerce programmes ask for a minimum level in <strong>Mathematics</strong> (not Mathematical Literacy), and science programmes ask for <strong>Physical Sciences</strong>. Language-heavy programmes such as law and humanities look closely at your language marks. Read the subject requirements for each programme before you rely on your total.</p>

<h2>What if my APS is lower than I hoped?</h2>
<p>A lower APS does not close the door on your future. You still have good options:</p>
<ul>
<li><strong>Apply for a diploma or higher certificate.</strong> These have lower entry requirements and many allow you to move on to further study.</li>
<li><strong>Try a TVET college.</strong> Public TVET colleges offer practical qualifications and are an affordable route into skilled work.</li>
<li><strong>Consider a learnership or internship.</strong> You earn a stipend while gaining a qualification or experience.</li>
<li><strong>Improve your marks.</strong> If you are still in Grade 11 or 12, a few extra points in the right subjects can open more programmes.</li>
<li><strong>Apply to more than one institution</strong> and choose realistic first, second and backup options.</li>
</ul>

<h2>How to check your chances</h2>
<p>Enter your marks into the VibeJobz <strong>APS Calculator</strong> to see which programme types you currently qualify for, which ones are “almost there”, and what the gap is. Then check each institution’s official requirements before you apply.</p>
${NOTE}`
},
{
  slug: 'how-to-improve-your-aps-score',
  date: '2026-12-04',
  title: 'How to Improve Your APS Score: 8 Practical Tips for Grade 11 and 12 Learners',
  desc: 'Practical ways to raise your APS score before applying: target the right subjects, use past papers, check remarking and rewrite options, and use a what-if calculator.',
  body: `
<p>Your APS is built from your subject marks, so improving it means improving the marks that count. The good news is that small gains in the right places add up quickly. Here are eight practical ways to raise your score.</p>

<h2>1. Learn where one extra mark gives you an extra point</h2>
<p>Points jump at 30%, 40%, 50%, 60%, 70% and 80%. A learner on 58% is just two marks away from earning another point, while a learner on 54% needs six. Look for subjects sitting just below a boundary and focus extra effort there first.</p>

<h2>2. Focus on subjects that count</h2>
<p>If your target institution leaves out Life Orientation, spend your study time on the subjects that are included. Check how your target institution counts subjects before you decide where to put your effort.</p>

<h2>3. Use past papers every week</h2>
<p>Practising with previous exam papers is one of the best ways to improve. It shows you how questions are asked, where you lose marks and how to manage your time. Mark your own work honestly and redo the questions you got wrong.</p>

<h2>4. Take your school-based assessment seriously</h2>
<p>Tests, assignments and projects during the year count towards your final mark, and Grade 11 and preliminary results are often used for early applications. Do not wait until final exams to start working hard.</p>

<h2>5. Get help early</h2>
<p>Ask your teacher about the topics you struggle with, form a study group, and use free study guides and past papers. Struggling with Mathematics or Physical Sciences? Short, regular practice sessions work better than last-minute cramming.</p>

<h2>6. Ask about remarking and rechecking</h2>
<p>If a final result is just below a boundary, for example 49% instead of 50%, find out about the official remarking or rechecking process and its deadlines. A few marks can change your rating level.</p>

<h2>7. Know your options after the results</h2>
<p>If your results are not what you needed, there are routes such as supplementary examinations and rewriting subjects. Ask your school or your provincial education department which options and deadlines apply to you, because they are time-sensitive.</p>

<h2>8. Use a “what if” calculator</h2>
<p>Instead of guessing, test it. The VibeJobz <strong>APS Calculator</strong> has a slider that shows how your total changes if one subject goes up or down. Try raising your weakest counted subject by 5 or 10 percent and see what that does for your options.</p>

<h2>Choose your subjects wisely early on</h2>
<p>If you are still in Grade 9 or 10, think about your future career before choosing subjects. Mathematics, Physical Sciences, Accounting and Life Sciences open many doors, while Mathematical Literacy limits some programmes. Talk to your teachers and check programme requirements before you lock in your subjects.</p>
${NOTE}`
},
{
  slug: 'matric-pass-requirements-bachelor-diploma-higher-certificate',
  date: '2026-12-04',
  title: 'Matric Pass Requirements: Bachelor, Diploma and Higher Certificate Explained',
  desc: 'Understand the difference between a Bachelor’s pass, Diploma pass and Higher Certificate pass in matric, what each allows you to study, and how it differs from your APS.',
  body: `
<p>When matric results come out, you will see what type of pass you achieved. This decides which <strong>kinds of qualifications</strong> you can apply for. It is not the same thing as your APS, which decides how competitive you are for a specific programme. Here is the difference.</p>

<h2>The three main pass levels in plain English</h2>
<table>
<thead><tr><th>Pass type</th><th>In simple terms</th><th>Usually leads to</th></tr></thead>
<tbody>
<tr><td>Bachelor’s pass</td><td>At least 40% in your Home Language, at least 50% in four other subjects (not counting Life Orientation), and at least 30% in one more subject</td><td>Degree, diploma or higher certificate study</td></tr>
<tr><td>Diploma pass</td><td>At least 40% in your Home Language and at least 40% in three other subjects (not counting Life Orientation)</td><td>Diploma or higher certificate study, for example at a university of technology or TVET college</td></tr>
<tr><td>Higher Certificate pass</td><td>At least 40% in your Home Language and in two other subjects, and at least 30% in three other subjects</td><td>Higher certificate programmes and some TVET college programmes</td></tr>
</tbody></table>
<p>On top of these marks, you generally need to pass at least six of your seven subjects. The exact rules are set by the Department of Basic Education, so confirm the current requirements with your school or on the department’s website.</p>

<h2>Pass level vs APS: what is the difference?</h2>
<ul>
<li><strong>Pass level</strong> is the minimum you must reach to be <em>eligible</em> for a type of qualification.</li>
<li><strong>APS</strong> is your points score that institutions use to <em>rank and select</em> applicants for a specific programme.</li>
<li>You need both: the right pass type and enough points, plus any required subjects.</li>
</ul>

<h2>Which route is right for you?</h2>
<p><strong>University degree:</strong> best for careers that need a full academic qualification, such as teaching, law, engineering or science. Requires a Bachelor’s pass and a competitive APS.</p>
<p><strong>Diploma:</strong> more practical and career-focused, often shorter, and a strong route into technical, business and IT careers.</p>
<p><strong>Higher certificate:</strong> a one-year entry qualification that can build your confidence and may lead into a diploma.</p>
<p><strong>TVET college:</strong> practical, skills-based programmes that prepare you for the workplace.</p>
<p><strong>Learnerships and internships:</strong> structured work-based programmes where you earn a stipend while you learn. Many accept learners with a National Senior Certificate.</p>

<h2>If you narrowly missed a pass level</h2>
<p>If a subject is just below the mark you needed, ask your school about the remarking and rechecking process straight away because the deadlines are short. If you did not reach the level you wanted, there are still pathways such as supplementary exams, rewriting subjects and starting with a lower-level qualification and building up.</p>

<h2>Check where you stand</h2>
<p>Use the VibeJobz <strong>APS Calculator</strong> to see which programme types match your marks right now, then explore bursaries and learnerships that fit your pathway.</p>
${NOTE}`
},
{
  slug: 'plan-your-future-after-matric-with-vibejobz',
  date: '2026-12-04',
  title: 'Plan Your Future After Matric: A Step-by-Step Guide to Study, Funding, Learnerships and Jobs',
  desc: 'A practical plan for life after matric in South Africa: check your APS, choose a pathway, find funding like NSFAS and bursaries, apply for learnerships and free courses, and start job hunting safely.',
  body: `
<p>Finishing matric opens up many options, and it can feel overwhelming. This step-by-step plan helps you move from “what now?” to a clear next move, using free tools on VibeJobz along the way.</p>

<h2>Step 1: Know your numbers</h2>
<p>Start with your marks. Work out your <a href="${SITE}/articles/how-to-calculate-your-aps-score/">APS score</a> and check which pass level you achieved (see our guide to <a href="${SITE}/articles/matric-pass-requirements-bachelor-diploma-higher-certificate/">matric pass requirements</a>). The VibeJobz APS Calculator in the <strong>After Matric</strong> section shows which degrees, diplomas and higher certificates you currently match.</p>

<h2>Step 2: Choose your pathway</h2>
<ul>
<li><strong>University:</strong> degrees for academic and professional careers.</li>
<li><strong>University of technology or TVET college:</strong> practical diplomas and skills programmes.</li>
<li><strong>Learnership or internship:</strong> earn a stipend while you learn.</li>
<li><strong>Work first:</strong> start earning, build experience and study part-time or online later.</li>
</ul>
<p>There is no single “right” choice. The best pathway is the one that fits your marks, your interests and your family’s situation.</p>

<h2>Step 3: Sort out funding early</h2>
<p><strong>NSFAS.</strong> The National Student Financial Aid Scheme funds eligible South African students at public universities and TVET colleges. At the time of writing, its bursary is aimed at applicants whose gross combined household income is R350,000 or less per year, verified SASSA grant recipients meet the financial requirement automatically, and students with disabilities have a higher income limit. A loan option exists for undergraduates in a higher household income range. Application windows change every year, so check the official NSFAS website for current dates and rules, and apply as early as you can. Applying to NSFAS does not mean you are accepted by an institution, so you must apply to institutions separately.</p>
<p><strong>Bursaries and scholarships.</strong> Companies, foundations and universities offer bursaries based on marks, field of study or financial need. Many have early deadlines, so start looking in Grade 11 or early Grade 12. VibeJobz lists local bursaries and fully funded study-abroad scholarships in the <strong>After Matric</strong> hub.</p>

<h2>Step 4: Look at learnerships and internships</h2>
<p>Learnerships combine classroom learning with workplace experience and usually pay a monthly stipend. They are an excellent option if you want to earn while you qualify. The VibeJobz <strong>Closing Soon</strong> page highlights learnerships, bursaries and internships with deadlines in the next 48 hours so you do not miss out, and you can send them to WhatsApp.</p>

<h2>Step 5: Build your skills with free courses</h2>
<p>Whether you are waiting for results, a place or a job, free courses strengthen your CV. Look for accredited or recognised options in digital skills, Microsoft Office, coding, data and AI, and public-service courses. Add every certificate to your CV.</p>

<h2>Step 6: Start applying for jobs the smart way</h2>
<ul>
<li>Prepare a clear one-page CV with your contact details, marks and any certificates.</li>
<li>Apply for entry-level roles, filtered by your province, on the VibeJobz job listings.</li>
<li>Follow the VibeJobz WhatsApp channel so new opportunities reach you quickly.</li>
<li>Apply only through the official link and keep a record of where you applied.</li>
</ul>

<h2>Stay safe from scams</h2>
<p>Genuine bursaries, learnerships and jobs do not ask you to pay to apply, and funders will never ask for your password or banking PIN. If someone asks for money or personal login details, walk away and report it.</p>

<h2>A simple timeline</h2>
<table>
<thead><tr><th>When</th><th>What to do</th></tr></thead>
<tbody>
<tr><td>Grade 11</td><td>Check subject requirements for your dream career and aim to raise your marks</td></tr>
<tr><td>Early Grade 12</td><td>Calculate your APS, shortlist institutions and start applying; look for bursaries</td></tr>
<tr><td>Mid-year to year-end</td><td>Apply for funding, keep checking deadlines and prepare for final exams</td></tr>
<tr><td>Results time</td><td>Confirm your pass level, accept offers, and use backup options if needed</td></tr>
<tr><td>After matric</td><td>Register, start a learnership or begin job hunting with a ready CV</td></tr>
</tbody></table>
${NOTE}`
}
];

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const words = html => html.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
const readMins = a => Math.max(1, Math.round(words(a.body) / 200));

const CSS = `:root{--bg:#fff;--fg:#1a1a1a;--mut:#666;--card:#f6f6f6;--line:#e2e2e2;--brand:#FF6B00}
@media(prefers-color-scheme:dark){:root{--bg:#121212;--fg:#eee;--mut:#aaa;--card:#1e1e1e;--line:#2c2c2c}}
*{box-sizing:border-box}body{margin:0;font:17px/1.7 system-ui,Segoe UI,Arial,sans-serif;background:var(--bg);color:var(--fg)}
a{color:var(--brand)}main{max-width:760px;margin:0 auto;padding:24px 16px 60px}
.top{padding:14px 16px;border-bottom:1px solid var(--line);display:flex;gap:18px;align-items:center;flex-wrap:wrap}
.top .logo{font-weight:800;font-size:19px;text-decoration:none;color:var(--fg)}.top .logo span{color:var(--brand)}
.top nav a{font-size:14px;font-weight:600;text-decoration:none;margin-right:14px}
h1{font-size:clamp(26px,5vw,36px);line-height:1.2;margin:8px 0 10px}h2{font-size:22px;margin:32px 0 8px}
.meta{color:var(--mut);font-size:14px;margin:0 0 20px}.crumbs{font-size:13px;color:var(--mut)}.crumbs a{color:var(--mut)}
table{width:100%;border-collapse:collapse;margin:16px 0;font-size:15px;display:block;overflow-x:auto}
th,td{border:1px solid var(--line);padding:8px 10px;text-align:left;vertical-align:top}th{background:var(--card)}
.note{background:var(--card);border-left:4px solid var(--brand);padding:12px 14px;border-radius:6px;font-size:15px;margin-top:28px}
.cta{background:var(--brand);color:#fff;border-radius:14px;padding:22px;margin:34px 0;text-align:center}
.cta h2{margin:0 0 6px;color:#fff}.cta p{margin:0 0 14px}
.cta a{display:inline-block;background:#fff;color:#c24e00;font-weight:800;padding:12px 22px;border-radius:10px;text-decoration:none}
ul.related{padding-left:20px}ul.cards{list-style:none;padding:0}ul.cards li{background:var(--card);border-radius:12px;padding:16px;margin:14px 0}
ul.cards a.t{font-weight:800;font-size:18px;text-decoration:none}ul.cards p{margin:6px 0 0;color:var(--mut);font-size:15px}
footer{border-top:1px solid var(--line);padding:24px 16px;text-align:center;font-size:14px;color:var(--mut)}footer a{margin:0 6px}`;

const HEADER = `<div class="top"><a class="logo" href="${SITE}/">Vibe<span>Jobz</span>ZA</a>
<nav><a href="${SITE}/">Home</a><a href="${SITE}/jobs/">Jobs</a><a href="${SITE}/articles/">Guides</a></nav></div>`;
const FOOTER = `<footer><a href="${SITE}/">Home</a> | <a href="${SITE}/articles/">Guides</a> | <a href="${SITE}/about.html">About</a> | <a href="${SITE}/contact.html">Contact</a> | <a href="${SITE}/privacy-policy.html">Privacy Policy</a> | <a href="${SITE}/terms.html">Terms</a></footer>`;

function layout({ title, desc, canonical, head, body }) {
  return `<!DOCTYPE html>
<html lang="en-ZA"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${canonical}"><meta name="robots" content="index, follow, max-image-preview:large">
<meta property="og:site_name" content="VibeJobz"><meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${canonical}">
<meta property="og:type" content="article"><meta property="og:image" content="${HERO}">
<meta name="twitter:card" content="summary_large_image">
<style>${CSS}</style>${head || ''}</head><body>${HEADER}<main>${body}</main>${FOOTER}</body></html>`;
}

const ld = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;

function articlePage(a) {
  const url = `${SITE}/articles/${a.slug}/`;
  const others = ARTICLES.filter(x => x.slug !== a.slug)
    .map(x => `<li><a href="${SITE}/articles/${x.slug}/">${esc(x.title)}</a></li>`).join('');
  const article = {
    '@context': 'https://schema.org', '@type': 'Article', headline: a.title, description: a.desc,
    image: [HERO], datePublished: a.date, dateModified: a.date, inLanguage: 'en-ZA',
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    author: { '@type': 'Organization', name: 'VibeJobz', url: SITE },
    publisher: { '@type': 'Organization', name: 'VibeJobz', url: SITE },
  };
  const crumbs = {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
      { '@type': 'ListItem', position: 2, name: 'Guides', item: `${SITE}/articles/` },
      { '@type': 'ListItem', position: 3, name: a.title, item: url },
    ],
  };
  return layout({
    title: `${a.title} | VibeJobz`, desc: a.desc, canonical: url, head: ld(article) + ld(crumbs),
    body: `<p class="crumbs"><a href="${SITE}/">Home</a> › <a href="${SITE}/articles/">Guides</a></p>
<h1>${esc(a.title)}</h1>
<p class="meta">By VibeJobz · Updated ${a.date} · ${readMins(a)} min read</p>
${a.body}
<div class="cta"><h2>Check your marks on VibeJobz</h2>
<p>Free APS calculator, bursaries, learnerships, free courses and job listings for South Africa.</p>
<a href="${SITE}/">Open VibeJobz</a></div>
<h2>Keep reading</h2><ul class="related">${others}</ul>`,
  });
}

function hubPage() {
  const items = ARTICLES.map(a => `<li><a class="t" href="${SITE}/articles/${a.slug}/">${esc(a.title)}</a>
<p>${esc(a.desc)}</p></li>`).join('');
  const hub = {
    '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'VibeJobz Guides', url: `${SITE}/articles/`,
    hasPart: ARTICLES.map(a => ({ '@type': 'Article', headline: a.title, url: `${SITE}/articles/${a.slug}/` })),
  };
  return layout({
    title: 'APS, Matric and Future Planning Guides for South Africans | VibeJobz',
    desc: 'Free guides on APS scores, matric pass requirements, bursaries, learnerships and planning your future after matric in South Africa.',
    canonical: `${SITE}/articles/`, head: ld(hub),
    body: `<h1>Guides for South African Matrics</h1>
<p class="meta">Free, practical advice on APS scores, pass requirements and planning your future.</p>
<ul class="cards">${items}</ul>`,
  });
}

function build() {
  const dir = path.join(OUT, 'articles');
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), hubPage());
  for (const a of ARTICLES) {
    fs.mkdirSync(path.join(dir, a.slug), { recursive: true });
    fs.writeFileSync(path.join(dir, a.slug, 'index.html'), articlePage(a));
  }
  console.log(`Done: ${ARTICLES.length} articles + hub -> ${dir}/`);
}

module.exports = { ARTICLES };
if (require.main === module) build();
