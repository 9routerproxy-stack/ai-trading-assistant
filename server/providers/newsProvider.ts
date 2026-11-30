import { XMLParser } from 'fast-xml-parser';
import crypto from 'node:crypto';
import process from 'node:process';
import type { NormalizedNewsArticle } from '../types.js';

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
});

function decodeHtml(html: string): string {
  if (!html) return '';
  return html
    .replace(/<[^>]*>?/gm, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .trim();
}

function extractRelatedCompanyAndSymbol(text: string): { company: string | null; symbols: string[] } {
  const upper = text.toUpperCase();
  const knownCompanies: [string, string][] = [
    ['RELIANCE', 'Reliance Industries'],
    ['TCS', 'Tata Consultancy Services'],
    ['INFY', 'Infosys'],
    ['HDFCBANK', 'HDFC Bank'],
    ['ICICIBANK', 'ICICI Bank'],
    ['SBIN', 'State Bank of India'],
    ['BHARTIARTL', 'Bharti Airtel'],
    ['ITC', 'ITC Limited'],
    ['LT', 'Larsen & Toubro'],
    ['TATAMOTORS', 'Tata Motors'],
    ['SUZLON', 'Suzlon Energy'],
    ['HAL', 'Hindustan Aeronautics'],
    ['BEL', 'Bharat Electronics'],
    ['ZOMATO', 'Zomato'],
    ['PAYTM', 'Paytm / One97 Communications'],
    ['NIFTY', 'NIFTY Index'],
    ['SENSEX', 'BSE Sensex'],
    ['RBI', 'Reserve Bank of India'],
  ];

  for (const [sym, comp] of knownCompanies) {
    if (upper.includes(sym) || upper.includes(comp.toUpperCase())) {
      return {
        company: comp,
        symbols: [sym],
      };
    }
  }

  return { company: null, symbols: [] };
}

// 1. Primary engine: Google News Financial RSS for Indian Markets
async function fetchGoogleNewsRss(query?: string, limit: number = 20): Promise<NormalizedNewsArticle[]> {
  try {
    const encodedTopic = query
      ? encodeURIComponent(`${query} Indian stock market when:7d`)
      : encodeURIComponent('Indian stock market OR Sensex OR Nifty when:2d');

    const url = `https://news.google.com/rss/search?q=${encodedTopic}&hl=en-IN&gl=IN&ceid=IN:en`;

    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko)',
      },
    });

    if (!res.ok) {
      console.warn(`Google News RSS returned HTTP ${res.status}`);
      return [];
    }

    const xml = await res.text();
    const parsed = xmlParser.parse(xml);
    const rawItems = parsed?.rss?.channel?.item;

    if (!rawItems) return [];

    const items = Array.isArray(rawItems) ? rawItems : [rawItems];
    const articles: NormalizedNewsArticle[] = [];

    for (const item of items.slice(0, limit)) {
      const rawTitle = decodeHtml(item.title || '');
      // Google News RSS titles usually end with " - Source Name"
      const dashIdx = rawTitle.lastIndexOf(' - ');
      let title = rawTitle;
      let parsedSource = '';
      if (dashIdx > 0) {
        title = rawTitle.substring(0, dashIdx).trim();
        parsedSource = rawTitle.substring(dashIdx + 3).trim();
      }

      const sourceObj = item.source;
      const source =
        (typeof sourceObj === 'object' && sourceObj?.['#text'])
          ? decodeHtml(sourceObj['#text'])
          : (typeof sourceObj === 'string' ? decodeHtml(sourceObj) : parsedSource || 'Financial News');

      const rawDesc = decodeHtml(item.description || title);
      const link = item.link || '';
      const pubDate = item.pubDate ? new Date(item.pubDate).toISOString() : new Date().toISOString();

      const { company, symbols } = extractRelatedCompanyAndSymbol(`${title} ${rawDesc}`);

      // Generate a deterministic article ID from URL or title
      const id = crypto.createHash('md5').update(link || title).digest('hex').substring(0, 12);

      articles.push({
        id: `news-${id}`,
        title,
        description: rawDesc.length > 300 ? `${rawDesc.substring(0, 297)}...` : rawDesc,
        source,
        url: link,
        publishedAt: pubDate,
        imageUrl: null,
        relatedCompany: company,
        relatedSymbols: symbols,
        sentiment: 'unanalyzed',
      });
    }

    return articles;
  } catch (err) {
    console.error('Error fetching Google News RSS:', err);
    return [];
  }
}

// 2. Optional external provider: GNews (if user provides GNEWS_API_KEY in .env)
async function fetchGNews(apiKey: string, query?: string, limit: number = 20): Promise<NormalizedNewsArticle[]> {
  try {
    const endpoint = query
      ? `https://gnews.io/api/v4/search?q=${encodeURIComponent(query)}&lang=en&country=in&max=${limit}&apikey=${apiKey}`
      : `https://gnews.io/api/v4/top-headlines?category=business&country=in&max=${limit}&apikey=${apiKey}`;

    const res = await fetch(endpoint);
    if (!res.ok) {
      console.warn(`GNews returned HTTP ${res.status}. Falling back to default provider.`);
      return [];
    }

    const data = (await res.json()) as any;
    if (!data.articles) return [];

    return data.articles.map((a: Record<string, unknown>) => {
      const title = (a.title as string) || '';
      const desc = (a.description as string) || '';
      const { company, symbols } = extractRelatedCompanyAndSymbol(`${title} ${desc}`);
      const link = (a.url as string) || '';
      const id = crypto.createHash('md5').update(link || title).digest('hex').substring(0, 12);

      return {
        id: `gnews-${id}`,
        title,
        description: desc,
        source: ((a.source as Record<string, string>)?.name) || 'GNews',
        url: link,
        publishedAt: (a.publishedAt as string) || new Date().toISOString(),
        imageUrl: (a.image as string) || null,
        relatedCompany: company,
        relatedSymbols: symbols,
        sentiment: 'unanalyzed',
      };
    });
  } catch (err) {
    console.error('Error fetching GNews:', err);
    return [];
  }
}

export async function getLatestNews(query?: string, limit: number = 15): Promise<NormalizedNewsArticle[]> {
  const gnewsKey = process.env.GNEWS_API_KEY || process.env.VITE_NEWS_API_KEY;

  if (gnewsKey) {
    const gnewsResults = await fetchGNews(gnewsKey, query, limit);
    if (gnewsResults.length > 0) {
      return gnewsResults;
    }
  }

  // Primary reliable provider
  return fetchGoogleNewsRss(query, limit);
}
