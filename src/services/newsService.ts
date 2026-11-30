import type { NewsItem } from '@/types';

export interface NewsProvider {
  getLatestNews(limit?: number, refresh?: boolean): Promise<NewsItem[]>;
  searchNews(query: string, limit?: number, refresh?: boolean): Promise<NewsItem[]>;
}

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

function mapServerArticleToNewsItem(article: any): NewsItem {
  let formattedTime = 'Recent';
  if (article.publishedAt) {
    try {
      const d = new Date(article.publishedAt);
      formattedTime = d.toLocaleDateString([], {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      formattedTime = article.publishedAt;
    }
  }

  return {
    id: article.id,
    headline: article.title,
    source: article.source,
    publishedAt: formattedTime,
    relatedCompany: article.relatedCompany || null,
    symbol: article.relatedSymbols?.[0] || null,
    description: article.description || article.title,
    url: article.url,
    imageUrl: article.imageUrl || null,
    relatedSymbols: article.relatedSymbols || [],
    sentiment: article.sentiment === 'unanalyzed' ? 'not-analyzed' : article.sentiment,
  };
}

export class RealNewsProvider implements NewsProvider {
  async getLatestNews(limit = 15, refresh = false): Promise<NewsItem[]> {
    try {
      const url = `${API_BASE}/api/news?limit=${limit}${refresh ? '&refresh=true' : ''}`;
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`Failed to fetch news: HTTP ${res.status}`);
      }
      const data = await res.json();
      return (data.news || []).map(mapServerArticleToNewsItem);
    } catch (err) {
      console.error('Error fetching latest news:', err);
      return [];
    }
  }

  async searchNews(query: string, limit = 15, refresh = false): Promise<NewsItem[]> {
    const cleanQuery = query.trim();
    if (!cleanQuery) return this.getLatestNews(limit, refresh);

    try {
      const url = `${API_BASE}/api/news/search?q=${encodeURIComponent(cleanQuery)}&limit=${limit}${refresh ? '&refresh=true' : ''}`;
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`Failed to search news: HTTP ${res.status}`);
      }
      const data = await res.json();
      return (data.news || []).map(mapServerArticleToNewsItem);
    } catch (err) {
      console.error(`Error searching news for "${query}":`, err);
      return [];
    }
  }
}

export const newsService: NewsProvider = new RealNewsProvider();
