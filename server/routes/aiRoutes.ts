import { Router, type Request, type Response } from 'express';
import {
  analyzeStockWithClaude,
  analyzeMarketWithClaude,
  isClaudeConfigured,
  getClaudeModel,
  ClaudeServiceError,
} from '../services/claudeService.js';
import type { TimeFrame } from '../types.js';

export const aiRouter = Router();

const VALID_TIMEFRAMES: TimeFrame[] = ['1D', '1W', '1M', '3M', '6M', '1Y'];

/**
 * GET /api/ai/status
 * Check if AI research service is available and configured
 */
aiRouter.get('/status', (_req: Request, res: Response) => {
  const configured = isClaudeConfigured();
  const model = getClaudeModel();

  res.json({
    success: true,
    data: {
      configured,
      provider: 'Anthropic Claude',
      model,
      capabilities: [
        'Evidence-grounded stock research',
        'Price action & trend analysis',
        'Financial news synthesis',
        'Conflicting signals detection',
        '3-tier scenario analysis',
        'Market overview research',
      ],
    },
  });
});

/**
 * POST /api/ai/analyze-stock
 * Generate comprehensive AI research report for a stock
 */
aiRouter.post('/analyze-stock', async (req: Request, res: Response) => {
  try {
    const { symbol, timeframe = '1M', refresh = false } = req.body;

    if (!symbol || typeof symbol !== 'string' || !symbol.trim()) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_SYMBOL',
          message: 'A valid stock symbol is required (e.g. RELIANCE, TCS, INFY)',
        },
      });
    }

    const cleanSymbol = symbol.trim().toUpperCase();
    if (!/^[A-Z0-9^.&_-]{1,20}$/.test(cleanSymbol)) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_SYMBOL',
          message: 'Symbol contains invalid characters. Use standard ticker formats.',
        },
      });
    }

    const cleanTimeframe = (
      VALID_TIMEFRAMES.includes(timeframe as TimeFrame) ? timeframe : '1M'
    ) as TimeFrame;

    const report = await analyzeStockWithClaude(
      cleanSymbol,
      cleanTimeframe,
      Boolean(refresh)
    );

    return res.json({
      success: true,
      data: report,
    });
  } catch (err: any) {
    if (err instanceof ClaudeServiceError) {
      return res.status(err.statusCode).json({
        success: false,
        error: {
          code: err.code,
          message: err.message,
          details: err.details,
        },
      });
    }

    console.error('[AI Router Error]', err);
    return res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: err.message || 'An unexpected error occurred during AI analysis',
      },
    });
  }
});

/**
 * POST /api/ai/analyze-market
 * Generate comprehensive AI research report for broader Indian market
 */
aiRouter.post('/analyze-market', async (req: Request, res: Response) => {
  try {
    const { timeframe = '1D', refresh = false } = req.body;

    const cleanTimeframe = (
      VALID_TIMEFRAMES.includes(timeframe as TimeFrame) ? timeframe : '1D'
    ) as TimeFrame;

    const report = await analyzeMarketWithClaude(cleanTimeframe, Boolean(refresh));

    return res.json({
      success: true,
      data: report,
    });
  } catch (err: any) {
    if (err instanceof ClaudeServiceError) {
      return res.status(err.statusCode).json({
        success: false,
        error: {
          code: err.code,
          message: err.message,
        },
      });
    }

    console.error('[AI Market Router Error]', err);
    return res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: err.message || 'An unexpected error occurred during market AI analysis',
      },
    });
  }
});
