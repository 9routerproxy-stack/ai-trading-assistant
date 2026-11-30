import { Router, type Request, type Response } from 'express';
import { getLatestNews } from '../providers/newsProvider.js';
import { memoryCache } from '../cache.js';

export const newsRouter = Router();

// GET /api/news
newsRouter.get('/', async (req: Request, res: Response) => {
  const limitParam = parseInt(req.query.limit as string, 10);
  const limit = !isNaN(limitParam) && limitParam > 0 ? Math.min(limitParam, 50) : 15;
  const refresh = req.query.refresh === 'true';
  const cacheKey = `news:latest:${limit}`;

  if (!refresh) {
    const cached = memoryCache.get(cacheKey);
    if (cached) {
      return res.json(cached);
    }
  }

  try {
    const news = await getLatestNews(undefined, limit);
    const responsePayload = {
      count: news.length,
      timestamp: new Date().toISOString(),
      provider: process.env.GNEWS_API_KEY ? 'GNews' : 'Google News RSS (Indian Markets)',
      news,
    };

    if (news.length > 0) {
      // News cache: 5 minutes (300 seconds)
      memoryCache.set(cacheKey, responsePayload, 300);
    }

    return res.json(responsePayload);
  } catch (err) {
    console.error('Error in /api/news:', err);
    return res.status(500).json({
      error: 'Failed to retrieve news',
      message: err instanceof Error ? err.message : 'Unknown error',
      news: [],
    });
  }
});

// GET /api/news/search?q=
newsRouter.get('/search', async (req: Request, res: Response) => {
  const query = (req.query.q as string)?.trim();
  if (!query) {
    return res.json({ query: '', count: 0, news: [] });
  }

  const limitParam = parseInt(req.query.limit as string, 10);
  const limit = !isNaN(limitParam) && limitParam > 0 ? Math.min(limitParam, 50) : 15;
  const refresh = req.query.refresh === 'true';
  const cacheKey = `news:search:${query.toLowerCase()}:${limit}`;

  if (!refresh) {
    const cached = memoryCache.get(cacheKey);
    if (cached) {
      return res.json(cached);
    }
  }

  try {
    const news = await getLatestNews(query, limit);
    const responsePayload = {
      query,
      count: news.length,
      timestamp: new Date().toISOString(),
      provider: process.env.GNEWS_API_KEY ? 'GNews' : 'Google News RSS (Indian Markets)',
      news,
    };

    if (news.length > 0) {
      memoryCache.set(cacheKey, responsePayload, 300);
    }

    return res.json(responsePayload);
  } catch (err) {
    console.error(`Error searching news for query "${query}":`, err);
    return res.status(500).json({
      error: 'Failed to search news',
      query,
      message: err instanceof Error ? err.message : 'Unknown error',
      news: [],
    });
  }
});
