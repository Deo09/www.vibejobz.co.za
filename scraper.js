require('dotenv').config();
const axios = require('axios');
const cheerio = require('cheerio');
const { createClient } = require('@supabase/supabase-js');

if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_KEY) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_KEY in environment variables.');
  process.exit(1);
}

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

const HTTP_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9'
};

// Covers Learnerships, Internships, Bursaries & Workplace-Based Learning (WBL) / Skills Development
const TARGETS = [
  { url: 'https://www.graduates24.com/learnerships', defaultType: 'learnership' },
  { url: 'https://www.graduates24.com/internshipprogrammes', defaultType: 'internship' },
  { url: 'https://www.graduates24.com/internships', defaultType: 'internship' },
  { url: 'https://www.graduates24.com/bursaries', defaultType: 'bursary' },
  { url: 'https://www.graduates24.com/youth-opportunities', defaultType: 'wbl_skills' }
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Classifies opportunity into: bursary, learnership, internship, or wbl_skills
 */
function classifyWBLCategory(title, bodyText, defaultType) {
  const combined = `${title} ${bodyText}`.toLowerCase();

  if (/\b(bursar(y|ies)|scholarship|nsfas|funding)\b/i.test(combined)) {
    return 'bursary';
  }
  if (/\b(learnership|apprenticeship|artisan|nqf\s*level)\b/i.test(combined)) {
    return 'learnership';
  }
  if (/\b(workplace[- ]based learning|wbl|skills development|skills programme|work integrated learning|wil\b|yes4youth|yes programme|seta)\b/i.test(combined)) {
    return 'wbl_skills';
  }
  if (/\b(internship|graduate programme|in-service training|young professional)\b/i.test(combined)) {
    return 'internship';
  }
  return defaultType;
}

/**
 * Extracts South African Rand stipend figures (e.g., R4,500 | R5 639,75 | R8174.80)
 */
function extractStipend(text) {
  const cleanText = text.replace(/\s+/g, ' ');
  const stipendContext = cleanText.match(/(?:stipend|allowance|monthly|remuneration|salary|earn)[^.]{0,60}?(R\s?\d{1,3}(?:[\s,]\d{3})*(?:[.,]\d{2})?)/i)
    || cleanText.match(/(R\s?\d{1,3}(?:[\s,]\d{3})*(?:[.,]\d{2})?)\s*(?:per month|\/pm|monthly|stipend|allowance)/i);

  if (stipendContext && stipendContext[1]) {
    return stipendContext[1].replace(/\s+/g, '');
  }
  if (/\b(stipend|monthly allowance|paid learnership|paid internship)\b/i.test(cleanText)) {
    return 'Stipend Provided';
  }
  return null;
}

/**
 * Unwraps aggregator redirect URLs and filters out social/share links
 */
function cleanDirectUrl(rawHref) {
  if (!rawHref) return null;
  let href = rawHref.trim();

  if (!href.startsWith('http://') && !href.startsWith('https://')) {
    return null;
  }

  try {
    const parsed = new URL(href);
    const host = parsed.hostname.toLowerCase();

    // Unwrap common redirect query parameters (?url=, ?redirect=, ?target=, ?to=)
    for (const param of ['url', 'redirect', 'target', 'to', 'dest', 'link']) {
      const redirected = parsed.searchParams.get(param);
      if (redirected && redirected.startsWith('http')) {
        href = redirected;
        break;
      }
    }

    const finalHost = new URL(href).hostname.toLowerCase();

    // Ignore internal Graduates24 links and social share buttons
    const blockedDomains = [
      'graduates24.com',
      'facebook.com',
      'twitter.com',
      'x.com',
      'whatsapp.com',
      'wa.me',
      'linkedin.com',
      'instagram.com',
      't.me',
      'youtube.com',
      'google.com/url'
    ];

    if (blockedDomains.some((domain) => finalHost.includes(domain))) {
      return null;
    }

    return href;
  } catch {
    return null;
  }
}

/**
 * Visits the detail page to extract Company, Stipend, WBL Category, and Direct Employer/SETA Apply Link
 */
async function fetchOpportunityDetails(listing) {
  try {
    const { data } = await axios.get(listing.url, { headers: HTTP_HEADERS, timeout: 15000 });
    const $ = cheerio.load(data);

    // Remove nav, header, footer, and sidebars so we only parse main content
    $('nav, header, footer, script, style, .sidebar').remove();

    const mainText = $('main, article, .entry-content, .job-description, body').first().text() || '';

    // 1. Extract Company Name (from "Company: Title" or Job Summary table)
    let company = null;
    if (listing.title.includes(':')) {
      const prefix = listing.title.split(':')[0].trim();
      if (prefix.length >= 2 && prefix.length <= 65) {
        company = prefix;
      }
    }

    if (!company) {
      $('li, tr, p, div').each((_, el) => {
        const line = $(el).text().replace(/\s+/g, ' ').trim();
        const match = line.match(/^Company\s*:?\s*(.+)$/i);
        if (match && match[1] && match[1].length < 70 && !company) {
          company = match[1].trim();
        }
      });
    }

    // 2. Extract Stipend & WBL Classification
    const stipend = extractStipend(mainText);
    const wblCategory = classifyWBLCategory(listing.title, mainText, listing.type);

    // 3. Extract Direct Application URL (prioritizing Apply buttons, then external employer/SETA links)
    let directApplyUrl = null;

    // Priority A: Explicit "Apply" buttons/links pointing externally
    $('a').each((_, el) => {
      if (directApplyUrl) return;
      const anchor = $(el);
      const linkText = anchor.text().trim().toLowerCase();
      const cleaned = cleanDirectUrl(anchor.attr('href'));

      if (cleaned && /\b(apply|application|portal|website|click here|official|register|submit)\b/i.test(linkText)) {
        directApplyUrl = cleaned;
      }
    });

    // Priority B: Any valid external employer/SETA/gov link inside the main article body
    if (!directApplyUrl) {
      $('main a, article a, .entry-content a, p a, li a').each((_, el) => {
        if (directApplyUrl) return;
        const cleaned = cleanDirectUrl($(el).attr('href'));
        if (cleaned) {
          directApplyUrl = cleaned;
        }
      });
    }

    return {
      ...listing,
      type: wblCategory,
      job_type: wblCategory,
      wbl_category: wblCategory,
      company: company || 'South African Employer / SETA',
      stipend,
      direct_apply_url: directApplyUrl || listing.url
    };
  } catch (err) {
    console.warn(`Detail fetch skipped for ${listing.url}: ${err.message}`);
    return {
      ...listing,
      wbl_category: listing.type,
      company: listing.title.includes(':') ? listing.title.split(':')[0].trim() : 'South African Employer / SETA',
      stipend: null,
      direct_apply_url: listing.url
    };
  }
}

async function scrapeOpportunities() {
  console.log('Starting live WBL scraper (Learnerships, Internships, Bursaries & Skills Development)...');
  const now = new Date();
  const nowIso = now.toISOString();

  try {
    // 1. Auto-delete expired records from Supabase first
    console.log('Cleaning up expired listings...');
    const { error: deleteError } = await supabase
      .from('jobs')
      .delete()
      .lt('closing_date', nowIso);

    if (deleteError) {
      console.error('Warning - could not delete expired jobs:', deleteError.message);
    } else {
      console.log('Expired listings removed.');
    }

    // 2. Collect active listing cards across all WBL categories
    const uniqueJobsMap = new Map();

    for (const target of TARGETS) {
      console.log(`Scanning ${target.defaultType} feed: ${target.url}...`);
      try {
        const { data } = await axios.get(target.url, { headers: HTTP_HEADERS, timeout: 15000 });
        const $ = cheerio.load(data);

        $('div, article, li').each((_, element) => {
          const el = $(element);
          const textContent = el.text() || '';

          if (!textContent.includes('Posted:') || !textContent.includes('Closes:') || textContent.length > 1200) {
            return;
          }

          const hasChildCard = el.find('div, article, li').toArray().some((child) => {
            const childText = $(child).text() || '';
            return childText.includes('Posted:') && childText.includes('Closes:');
          });
          if (hasChildCard) return;

          const linkEl = el.find('h2 a, h3 a, h4 a, a[href*="graduates24.com/"]').first();
          const fallbackLink = linkEl.length ? linkEl : el.find('a').first();
          let url = fallbackLink.attr('href');

          const titleEl = el.find('h2, h3, h4, strong').first();
          const title = (titleEl.text() || fallbackLink.text()).trim();

          if (
            !title ||
            !url ||
            url === '#' ||
            /\/(learnerships|internships|internshipprogrammes|bursaries|youth-opportunities)\/?$/i.test(url)
          ) {
            return;
          }

          if (url.startsWith('/')) {
            url = 'https://www.graduates24.com' + url;
          }

          const dateMatch = textContent.match(/Closes:\s*(\d{1,2}\s+[a-zA-Z]{3,9}\s+\d{4})/i);
          if (!dateMatch) return;

          const parsedDate = new Date(`${dateMatch[1]} 23:59:59`);
          if (isNaN(parsedDate.getTime()) || parsedDate < now) return;

          if (!uniqueJobsMap.has(url)) {
            const initialType = classifyWBLCategory(title, textContent, target.defaultType);
            uniqueJobsMap.set(url, {
              title,
              url,
              type: initialType,
              job_type: initialType,
              closing_date: parsedDate.toISOString(),
              source: 'graduates24'
            });
          }
        });
      } catch (feedErr) {
        console.warn(`Feed warning (${target.url}): ${feedErr.message}`);
      }
    }

    const rawListings = Array.from(uniqueJobsMap.values());
    console.log(`Found ${rawListings.length} active listings. Fetching company, stipend & direct apply links...`);

    // 3. Enrich each listing with Company, Stipend, WBL category & Direct Apply URL
    const enrichedJobs = [];
    for (const listing of rawListings) {
      const enriched = await fetchOpportunityDetails(listing);
      enrichedJobs.push(enriched);
      await sleep(400); // Polite delay between detail requests
    }

    // 4. Push fresh, active listings to Supabase
    if (enrichedJobs.length > 0) {
      console.log('Sample enriched record:', enrichedJobs[0]);
      const { data: upsertedData, error } = await supabase
        .from('jobs')
        .upsert(enrichedJobs, { onConflict: 'url' })
        .select();

      if (error) throw error;
      console.log(`Successfully synced ${upsertedData?.length ?? enrichedJobs.length} WBL rows to Supabase.`);
    } else {
      console.log('No active opportunities matched the parser.');
    }
  } catch (error) {
    console.error('Scraper failed:', error.response ? `HTTP ${error.response.status} - ${error.message}` : error.message);
    process.exit(1);
  }
}

scrapeOpportunities();

    
