import { Router, type Request, type Response } from 'express';
import { searchStocks } from '../providers/marketDataProvider.js';
import { getCompanyFundamentals } from '../services/fundamentalsService.js';
import { memoryCache } from '../cache.js';

export const stockRouter = Router();

// GET /api/stocks/search?q=
stockRouter.get('/search', async (req: Request, res: Response) => {
  const query = (req.query.q as string)?.trim();
  if (!query) {
    return res.json({ query: '', results: [] });
  }

  const cacheKey = `search:${query.toLowerCase()}`;
  const cached = memoryCache.get(cacheKey);
  if (cached) {
    return res.json(cached);
  }

  try {
    const results = await searchStocks(query);
    const responsePayload = {
      query,
      count: results.length,
      results,
    };

    // Cache search results for 10 minutes
    memoryCache.set(cacheKey, responsePayload, 600);

    return res.json(responsePayload);
  } catch (err) {
    console.error(`Error searching stocks for query "${query}":`, err);
    return res.status(500).json({
      error: 'Failed to search stocks',
      query,
      results: [],
    });
  }
});

// GET /api/stocks/:symbol/fundamentals
stockRouter.get('/:symbol/fundamentals', async (req: Request, res: Response) => {
  const rawSymbol = req.params.symbol;
  const symbol = Array.isArray(rawSymbol) ? rawSymbol[0] : rawSymbol;
  if (!symbol) {
    return res.status(400).json({ success: false, error: 'Stock symbol is required' });
  }

  const refresh = req.query.refresh === 'true';

  try {
    const fundamentals = await getCompanyFundamentals(symbol, refresh);
    if (!fundamentals) {
      return res.status(404).json({
        success: false,
        error: `Financial fundamentals for "${symbol}" not found or unavailable on NSE/BSE.`,
        symbol,
      });
    }

    return res.json({
      success: true,
      symbol: fundamentals.symbol,
      data: fundamentals,
    });
  } catch (err) {
    console.error(`Error fetching fundamentals for ${symbol}:`, err);
    return res.status(500).json({
      success: false,
      error: 'Internal error retrieving company fundamentals',
      message: err instanceof Error ? err.message : 'Unknown error',
    });
  }
});

// GET /api/stocks/:symbol/financials?period=quarterly|annual
stockRouter.get('/:symbol/financials', async (req: Request, res: Response) => {
  const rawSymbol = req.params.symbol;
  const symbol = Array.isArray(rawSymbol) ? rawSymbol[0] : rawSymbol;
  if (!symbol) {
    return res.status(400).json({ success: false, error: 'Stock symbol is required' });
  }

  const periodParam = (req.query.period as string)?.toLowerCase();
  const period: 'quarterly' | 'annual' = periodParam === 'annual' ? 'annual' : 'quarterly';
  const refresh = req.query.refresh === 'true';

  try {
    const fundamentals = await getCompanyFundamentals(symbol, refresh);
    if (!fundamentals) {
      return res.status(404).json({
        success: false,
        error: `Financial statements for "${symbol}" not found or unavailable.`,
        symbol,
      });
    }

    return res.json({
      success: true,
      symbol: fundamentals.symbol,
      period,
      data: {
        incomeStatement: fundamentals.incomeStatement[period],
        balanceSheet: fundamentals.balanceSheet[period],
        cashFlow: fundamentals.cashFlow[period],
      },
    });
  } catch (err) {
    console.error(`Error fetching financials for ${symbol}:`, err);
    return res.status(500).json({
      success: false,
      error: 'Internal error retrieving financial statements',
      message: err instanceof Error ? err.message : 'Unknown error',
    });
  }
});

// GET /api/stocks/:symbol/ratios
stockRouter.get('/:symbol/ratios', async (req: Request, res: Response) => {
  const rawSymbol = req.params.symbol;
  const symbol = Array.isArray(rawSymbol) ? rawSymbol[0] : rawSymbol;
  if (!symbol) {
    return res.status(400).json({ success: false, error: 'Stock symbol is required' });
  }

  const refresh = req.query.refresh === 'true';

  try {
    const fundamentals = await getCompanyFundamentals(symbol, refresh);
    if (!fundamentals) {
      return res.status(404).json({
        success: false,
        error: `Financial ratios for "${symbol}" not found or unavailable.`,
        symbol,
      });
    }

    return res.json({
      success: true,
      symbol: fundamentals.symbol,
      data: fundamentals.ratios,
    });
  } catch (err) {
    console.error(`Error fetching ratios for ${symbol}:`, err);
    return res.status(500).json({
      success: false,
      error: 'Internal error retrieving financial ratios',
      message: err instanceof Error ? err.message : 'Unknown error',
    });
  }
});

// GET /api/stocks/:symbol/financial-history?period=quarterly|annual
stockRouter.get('/:symbol/financial-history', async (req: Request, res: Response) => {
  const rawSymbol = req.params.symbol;
  const symbol = Array.isArray(rawSymbol) ? rawSymbol[0] : rawSymbol;
  if (!symbol) {
    return res.status(400).json({ success: false, error: 'Stock symbol is required' });
  }

  const periodParam = (req.query.period as string)?.toLowerCase();
  const period: 'quarterly' | 'annual' = periodParam === 'annual' ? 'annual' : 'quarterly';
  const refresh = req.query.refresh === 'true';

  try {
    const fundamentals = await getCompanyFundamentals(symbol, refresh);
    if (!fundamentals) {
      return res.status(404).json({
        success: false,
        error: `Financial history for "${symbol}" not found or unavailable.`,
        symbol,
      });
    }

    return res.json({
      success: true,
      symbol: fundamentals.symbol,
      period,
      data: fundamentals.history[period],
    });
  } catch (err) {
    console.error(`Error fetching financial history for ${symbol}:`, err);
    return res.status(500).json({
      success: false,
      error: 'Internal error retrieving financial history',
      message: err instanceof Error ? err.message : 'Unknown error',
    });
  }
});

// GET /api/stocks/:symbol/peers
stockRouter.get('/:symbol/peers', async (req: Request, res: Response) => {
  const rawSymbol = req.params.symbol;
  const symbol = Array.isArray(rawSymbol) ? rawSymbol[0] : rawSymbol;
  if (!symbol) {
    return res.status(400).json({ success: false, error: 'Stock symbol is required' });
  }

  const refresh = req.query.refresh === 'true';

  try {
    const fundamentals = await getCompanyFundamentals(symbol, refresh);
    if (!fundamentals) {
      return res.status(404).json({
        success: false,
        error: `Peer comparison for "${symbol}" not found or unavailable.`,
        symbol,
      });
    }

    return res.json({
      success: true,
      symbol: fundamentals.symbol,
      data: fundamentals.peers,
    });
  } catch (err) {
    console.error(`Error fetching peers for ${symbol}:`, err);
    return res.status(500).json({
      success: false,
      error: 'Internal error retrieving peer comparison',
      message: err instanceof Error ? err.message : 'Unknown error',
    });
  }
});
