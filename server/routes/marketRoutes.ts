import { Router, type Request, type Response } from 'express';
import {
  fetchAllIndices,
  fetchStockQuote,
  fetchHistoricalData,
  isIndianMarketOpen,
} from '../providers/marketDataProvider.js';
import { memoryCache } from '../cache.js';
import type { TimeFrame } from '../types.js';

export const marketRouter = Router();

// GET /api/market/overview
marketRouter.get('/overview', async (req: Request, res: Response) => {
  const refresh = req.query.refresh === 'true';
  const cacheKey = 'market:overview';

  if (!refresh) {
    const cached = memoryCache.get(cacheKey);
    if (cached) {
      return res.json(cached);
    }
  }

  try {
    const indices = await fetchAllIndices();
    const marketState = isIndianMarketOpen();
    const responsePayload = {
      indices,
      marketStatus: marketState.status,
      isOpen: marketState.isOpen,
      reason: marketState.reason,
      timestamp: new Date().toISOString(),
    };

    // Cache overview for 60 seconds
    memoryCache.set(cacheKey, responsePayload, 60);

    return res.json(responsePayload);
  } catch (err) {
    console.error('Error fetching market overview:', err);
    return res.status(500).json({
      error: 'Failed to retrieve market overview',
      message: err instanceof Error ? err.message : 'Unknown error',
      indices: [],
    });
  }
});

// GET /api/market/quote/:symbol
marketRouter.get('/quote/:symbol', async (req: Request, res: Response) => {
  const rawSymbol = req.params.symbol;
  const symbol = Array.isArray(rawSymbol) ? rawSymbol[0] : rawSymbol;
  if (!symbol) {
    return res.status(400).json({ error: 'Stock symbol is required' });
  }

  const refresh = req.query.refresh === 'true';
  const cacheKey = `quote:${symbol.toUpperCase()}`;

  if (!refresh) {
    const cached = memoryCache.get(cacheKey);
    if (cached) {
      return res.json(cached);
    }
  }

  try {
    const quote = await fetchStockQuote(symbol);

    if (quote.dataStatus !== 'unavailable') {
      memoryCache.set(cacheKey, quote, 60);
    }

    return res.json(quote);
  } catch (err) {
    console.error(`Error fetching quote for ${symbol}:`, err);
    return res.status(500).json({
      error: `Failed to retrieve quote for ${symbol}`,
      message: err instanceof Error ? err.message : 'Unknown error',
      symbol,
      dataStatus: 'unavailable',
    });
  }
});

// GET /api/market/history/:symbol
marketRouter.get('/history/:symbol', async (req: Request, res: Response) => {
  const rawSymbol = req.params.symbol;
  const symbol = Array.isArray(rawSymbol) ? rawSymbol[0] : rawSymbol;
  if (!symbol) {
    return res.status(400).json({ error: 'Stock symbol is required' });
  }

  const allowedTimeframes: TimeFrame[] = ['1D', '1W', '1M', '3M', '6M', '1Y'];
  const requestedTf = (req.query.timeframe as string)?.toUpperCase() as TimeFrame;
  const timeframe: TimeFrame = allowedTimeframes.includes(requestedTf) ? requestedTf : '1D';

  const refresh = req.query.refresh === 'true';
  const cacheKey = `history:${symbol.toUpperCase()}:${timeframe}`;

  if (!refresh) {
    const cached = memoryCache.get(cacheKey);
    if (cached) {
      return res.json(cached);
    }
  }

  try {
    const history = await fetchHistoricalData(symbol, timeframe);

    if (history.data.length > 0) {
      // Historical data cache: 5 minutes (300 seconds)
      memoryCache.set(cacheKey, history, 300);
    }

    return res.json(history);
  } catch (err) {
    console.error(`Error fetching history for ${symbol}:`, err);
    return res.status(500).json({
      error: `Failed to retrieve historical data for ${symbol}`,
      message: err instanceof Error ? err.message : 'Unknown error',
      symbol,
      timeframe,
      data: [],
    });
  }
});
