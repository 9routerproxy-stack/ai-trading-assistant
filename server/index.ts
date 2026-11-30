import express, { type Request, type Response, type NextFunction } from 'express';
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { marketRouter } from './routes/marketRoutes.js';
import { stockRouter } from './routes/stockRoutes.js';
import { newsRouter } from './routes/newsRoutes.js';
import { aiRouter } from './routes/aiRoutes.js';
import { isClaudeConfigured, getClaudeModel } from './services/claudeService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from project root
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const app = express();
const PORT = process.env.PORT || 3001;

// Basic middleware
app.use(express.json());

// Enable CORS for local dev
app.use((req: Request, res: Response, next: NextFunction) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

// Request logger
app.use((req: Request, _res: Response, next: NextFunction) => {
  const start = Date.now();
  _res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`[API] ${req.method} ${req.originalUrl} -> ${_res.statusCode} (${duration}ms)`);
  });
  next();
});

// GET /api/health
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    service: 'ai-trading-assistant-backend',
    version: '1.0.0',
    providers: {
      marketData: 'Yahoo Finance (NSE/BSE Indices & Equities)',
      news: process.env.GNEWS_API_KEY ? 'GNews (API Key Configured)' : 'Google News RSS (Indian Business & Markets)',
      aiIntelligence: isClaudeConfigured() ? `Anthropic Claude (${getClaudeModel()})` : 'Not Configured (Missing ANTHROPIC_API_KEY in .env)',
    },
  });
});

// Mount modular sub-routers
app.use('/api/market', marketRouter);
app.use('/api/stocks', stockRouter);
app.use('/api/news', newsRouter);
app.use('/api/ai', aiRouter);

// 404 handler for unmatched /api routes
app.use('/api', (req: Request, res: Response) => {
  res.status(404).json({
    error: 'API endpoint not found',
    path: req.originalUrl,
  });
});

// Global error handling middleware
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[API Error]:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: err.message,
  });
});

process.on('uncaughtException', (err) => {
  console.error('[UNCAUGHT EXCEPTION]:', err);
});

process.on('unhandledRejection', (reason) => {
  console.error('[UNHANDLED REJECTION]:', reason);
});

app.listen(PORT, () => {
  console.log(`AI Trading Assistant API server running on http://localhost:${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/api/health`);
});
