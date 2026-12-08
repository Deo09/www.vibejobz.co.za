require('dotenv').config();
const axios = require('axios');
const cheerio = require('cheerio');
const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY;
const INDEXNOW_KEY = process.env.INDEXNOW_KEY || '';
const SITE_HOST = 'www.vibejobz.co.za';
const SITE_ORIGIN = `https://${SITE_HOST}`;

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_KEY in environment variables.');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

const HTTP_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'en-ZA,en;q=0.9'
};

const TARGETS = [
  {
    url: 'https://www.graduates24.com/learnerships',
    defaultCategory: 'Learnership',
    defaultWblCategory: 'Learnership'
  },
  {
    url: 'https://www.graduates24.com/internshipprogrammes',
    defaultCategory: 'Internship',
    defaultWblCategory: 'Graduate / Internship Programme'
  },
  {
    url: 'https://www.graduates24.com/bursaries',
    defaultCategory: 'Bursary',
    defaultWblCategory: 'Bursary / Study Funding'
  },
  {
    url: 'https://www.graduates24.com/youth-opportunities',
    defaultCategory: 'WBL / Skills Programme',
    defaultWblCategory: 'Workplace-Based Learning (WBL)'
  }
];

function cleanText(str = '') {
  return str.replace(/\s+/g, ' ').trim();
}

function parseClosingDate(rawText = '') {
  const match = rawText.match(/Closes:\s*(\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4})/i);
  if (!match) return null;

  const parsed = new Date(match[1]);
  if (Number.isNaN(parsed.getTime())) return null;

  return parsed.toISOString().split('T')[0];
}

function extractLocation($, $card) {
  const mapEl = $card.find('.g24-card-meta .fa-map-marker').parent();
  if (mapEl.length) {
    return cleanText(mapEl.text());
  }
  const metaText = cleanText($card.find('.g24-card-meta').text());
  const locMatch = metaText.match(/Posted:\s*\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4}\s+(.+?)\s+Closes:/i);
  return locMatch ? cleanText(locMatch[1]) : 'South Africa';
}

function inferCompany(title, detailCompany = '') {
  if (detailCompany && detailCompany.length > 1) return detailCompany;
  const colonSplit = title.split(':')[0];
  if (colonSplit && colonSplit.length > 1 && colonSplit.length < 60 && colonSplit !== title) {
    return cleanText(colonSplit);
  }
  return 'Various / Partner Employer';
}

function inferStipend(text = '') {
  const randMatch = text.match(/R\s?\d[\d\s,.]*(?:\s*(?:p\/?m|per\s*month|monthly|stipend|p\.a\.|annually))?/i);
  if (randMatch) return cleanText(randMatch[0]);
  if (/unpaid|no\s*stipend/i.test(text)) return 'Not specified / Unpaid';
  return 'Market-related / Stipend details on application';
}

function classifyWbl(title, text, fallbackWbl) {
  const combined = `${title} ${text}`.toLowerCase();
  if (combined.includes('yes4youth') || /\byes\b/.test(combined)) return 'YES Programme (Youth Employment Service)';
  if (combined.includes('learnership')) return 'Learnership';
  if (combined.includes('internship') || combined.includes('graduate programme')) return 'Graduate / Internship Programme';
  if (combined.includes('bursary') || combined.includes('scholarship')) return 'Bursary / Study Funding';
  if (combined.includes('apprenticeship') || combined.includes('artisan')) return 'Apprenticeship / Artisan WBL';
  if (combined.includes('wil') || combined.includes('work integrated')) return 'Work Integrated Learning (WIL)';
  return fallbackWbl;
}

function unwrapApplyUrl(rawHref = '', pageUrl = '') {
  if (!rawHref) return null;
  try {
    const resolved = new URL(rawHref, pageUrl);
    const wrapped = resolved.searchParams.get('url') || resolved.searchParams.get('redirect') || resolved.searchParams.get('to');
    if (wrapped) {
      return decodeURIComponent(wrapped);
    }
    if (!resolved.hostname.includes('graduates24.com')) {
      return resolved.toString();
    }
    return resolved.toString();
  } catch {
    return null;
  }
}

async function fetchOpportunityDetails(detailUrl, title, fallbackWbl) {
  try {
    const { data } = await axios.get(detailUrl, {
      headers: HTTP_HEADERS,
      timeout: 15000
    });
    const $ = cheerio.load(data);

    const bodyText = cleanText($('main, article, .g24-job-details, .container, body').first().text());

    let detailCompany = '';
    $('dt, th, strong, span, p, div, li').each((_, el) => {
      if (detailCompany) return;
      const txt = cleanText($(el).text());
      const m = txt.match(/^(?:Company|Employer|Host\s*Company|Organisation|Organization)\s*:\s*(.+)$/i);
      if (m && m[1].length > 1 && m[1].length < 100) {
        detailCompany = cleanText(m[1]);
      }
    });

    let directApplyUrl = detailUrl;
    $('a[href]').each((_, a) => {
      const href = $(a).attr('href') || '';
      const anchorText = cleanText($(a).text()).toLowerCase();
      if (
        /apply|external|application|portal/i.test(anchorText) &&
        href &&
        !href.startsWith('#') &&
        !href.startsWith('mailto:') &&
        !href.includes('javascript:')
      ) {
        const candidate = unwrapApplyUrl(href, detailUrl);
        if (candidate && !candidate.includes('graduates24.com')) {
          directApplyUrl = candidate;
          return false;
        }
      }
    });

    return {
      company: inferCompany(title, detailCompany),
      stipend: inferStipend(bodyText),
      wbl_category: classifyWbl(title, bodyText, fallbackWbl),
      direct_apply_url: directApplyUrl
    };
  } catch (err) {
    return {
      company: inferCompany(title, ''),
      stipend: 'Market-related / Stipend details on application',
      wbl_category: classifyWbl(title, title, fallbackWbl),
      direct_apply_url: detailUrl
    };
  }
}

async function cleanupExpired() {
  console.log('Cleaning up expired listings...');
  const today = new Date().toISOString().split('T')[0];
  const { error } = await supabase.from('jobs').delete().lt('closing_date', today);
  if (error) {
    console.warn('Expired cleanup warning:', error.message);
  } else {
    console.log('Expired listings removed.');
  }
}

async function scrapeFeed(target) {
  console.log(`Scraping ${target.defaultCategory}s from ${target.url}...`);
  let html = '';
  try {
    const res = await axios.get(target.url, {
      headers: HTTP_HEADERS,
      timeout: 20000
    });
    html = res.data;
  } catch (err) {
    console.warn(`Failed to fetch ${target.url}: ${err.message}`);
    return [];
  }

  const $ = cheerio.load(html);
  const today = new Date().toISOString().split('T')[0];
  const items = [];

  $('.g24-job-card').each((_, cardEl) => {
    const $card = $(cardEl);

    const rawHref =
      $card.find('a.g24-card-link').attr('href') ||
      $card.find('a[href]').first().attr('href') ||
      '';
    if (!rawHref) return;

    const sourceUrl = new URL(rawHref, target.url).toString();

    const $titleClone = $card.find('.g24-card-title, h2, h3').first().clone();
    $titleClone.find('.g24-badge-new, .badge, span.label').remove();
    const title = cleanText($titleClone.text());
    if (!title) return;

    const metaText = cleanText($card.find('.g24-card-meta').text());
    const closingDate = parseClosingDate(metaText);
    if (closingDate && closingDate < today) return;

    const location = extractLocation($, $card);
    const summary = cleanText($card.find('.g24-card-body p').first().text());

    items.push({
      title,
      source_url: sourceUrl,
      location,
      closing_date: closingDate,
      summary,
      category: target.defaultCategory,
      wbl_category: target.defaultWblCategory
    });
  });

  return items;
}

async function pingIndexNow(urls) {
  if (!INDEXNOW_KEY || !urls.length) {
    console.log('IndexNow skipped (INDEXNOW_KEY not set or no URLs to submit).');
    return;
  }

  const batchSize = 100;
  for (let i = 0; i < urls.length; i += batchSize) {
    const batch = urls.slice(i, i + batchSize);
    const batchNum = Math.floor(i / batchSize) + 1;
    try {
      const res = await axios.post(
        'https://api.indexnow.org/indexnow',
        {
          host: SITE_HOST,
          key: INDEXNOW_KEY,
          keyLocation: `${SITE_ORIGIN}/${INDEXNOW_KEY}.txt`,
          urlList: batch
        },
        {
          headers: { 'Content-Type': 'application/json; charset=utf-8' },
          timeout: 15000
        }
      );
      console.log(`IndexNow batch ${batchNum} (${batch.length} URLs) -> HTTP ${res.status}`);
    } catch (err) {
      const status = err.response ? err.response.status : err.message;
      console.warn(`IndexNow batch ${batchNum} warning -> ${status}`);
    }
  }
}

async function run() {
  console.log('Starting live scraper for South African WBL, learnerships & internships...');
  await cleanupExpired();

  const seenUrls = new Set();
  const rawListings = [];

  for (const target of TARGETS) {
    const found = await scrapeFeed(target);
    for (const item of found) {
      if (!seenUrls.has(item.source_url)) {
        seenUrls.add(item.source_url);
        rawListings.push(item);
      }
    }
  }

  if (!rawListings.length) {
    console.log('No active opportunities matched the parser. Check if Graduates24 changed its HTML or blocked the request.');
    return;
  }

  console.log(`Found ${rawListings.length} unique active listings. Enriching details...`);

  const enrichedRows = [];
  for (const item of rawListings) {
    const details = await fetchOpportunityDetails(item.source_url, item.title, item.wbl_category);
    enrichedRows.push({
      title: item.title,
      company: details.company,
      location: item.location,
      closing_date: item.closing_date,
      category: item.category,
      wbl_category: details.wbl_category,
      stipend: details.stipend,
      source_url: item.source_url,
      direct_apply_url: details.direct_apply_url,
      description: item.summary || `${item.title} in ${item.location} (${details.wbl_category}).`,
      updated_at: new Date().toISOString()
    });
  }

  const { error: upsertError } = await supabase
    .from('jobs')
    .upsert(enrichedRows, { onConflict: 'source_url' });

  if (upsertError) {
    console.error('Supabase upsert failed:', upsertError.message);
    process.exit(1);
  }

  console.log(`Successfully upserted ${enrichedRows.length} opportunities into Supabase.`);

  await pingIndexNow([
    `${SITE_ORIGIN}/`,
    `${SITE_ORIGIN}/aps-calculator`,
    `${SITE_ORIGIN}/articles/what-is-a-good-aps-score-in-south-africa`,
    `${SITE_ORIGIN}/articles/matric-pass-requirements-bachelor-diploma-higher-certificate`,
    `${SITE_ORIGIN}/articles/plan-your-future-after-matric-with-vibejobz`
  ]);
}

run().catch((err) => {
  console.error('Fatal scraper error:', err);
  process.exit(1);
});

    
