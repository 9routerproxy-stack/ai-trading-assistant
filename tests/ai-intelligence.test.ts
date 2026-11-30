import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  prepareStockData,
  prepareMarketOverviewData,
} from '../server/services/dataPreparationService.js';
import {
  validateAndNormalizeReport,
  isClaudeConfigured,
  getClaudeModel,
  ClaudeServiceError,
} from '../server/services/claudeService.js';
import { memoryCache } from '../server/cache.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runTests() {
  console.log('🧪 Starting Milestone 3 — Claude AI Intelligence & Research Engine Tests\n');

  let passed = 0;
  let failed = 0;

  function test(name: string, fn: () => void | Promise<void>) {
    return Promise.resolve()
      .then(fn)
      .then(() => {
        console.log(`  ✅ PASS: ${name}`);
        passed++;
      })
      .catch((err) => {
        console.error(`  ❌ FAIL: ${name}`);
        console.error(`     ${err instanceof Error ? err.message : err}`);
        failed++;
      });
  }

  // 1. Data Preparation Engine: Stock Data
  await test('Data Preparation Engine prepares structured stock data package', async () => {
    const data = await prepareStockData('RELIANCE', '1M');

    assert.ok(data.stock, 'Should contain stock information');
    assert.strictEqual(data.stock.symbol, 'RELIANCE');
    assert.ok(data.stock.companyName, 'Should have company name');
    assert.ok(typeof data.stock.currentPrice === 'number' && data.stock.currentPrice > 0, 'Should have live price');

    assert.ok(data.historical, 'Should contain historical market data');
    assert.strictEqual(data.historical.timeframe, '1M');
    assert.ok(data.historical.totalPoints > 0, 'Should have historical candle points');
    assert.ok(data.historical.progressionSummary.length <= 25, 'Historical progression should be concisely downsampled');

    assert.ok(Array.isArray(data.news), 'Should contain financial news');
    assert.ok(Array.isArray(data.broaderMarket.indices), 'Should contain broader indices');
    assert.ok(data.broaderMarket.indices.length >= 2, 'Should include benchmark indices (NIFTY/SENSEX)');

    assert.ok(data.dataQuality, 'Should contain data quality assessment');
    assert.ok(['complete', 'partial', 'insufficient'].includes(data.dataQuality.status), 'Valid quality status');

    assert.ok(Array.isArray(data.sources), 'Should contain grounded source list');
    assert.ok(data.sources.some((s) => s.type === 'quote'), 'Sources must include quote feed');
    assert.ok(data.sources.some((s) => s.type === 'historical'), 'Sources must include historical feed');
  });

  // 2. Data Preparation Engine: Market Overview
  await test('Data Preparation Engine prepares broader market overview data', async () => {
    const data = await prepareMarketOverviewData('1D');

    assert.ok(Array.isArray(data.indices), 'Should contain index array');
    assert.ok(data.indices.length > 0, 'Indices array must not be empty');
    assert.ok(data.marketSession, 'Should report market session status');
    assert.ok(Array.isArray(data.news), 'Should contain general financial news');
    assert.ok(Array.isArray(data.sources), 'Should compile grounded sources');
  });

  // 3. Schema Validator & Normalizer: Valid Report
  await test('Schema Validator accepts well-formed AI response and normalizes all sections', async () => {
    const mockPrepared = await prepareStockData('RELIANCE', '1M');

    const mockAiResponse = {
      marketContext: {
        summary: 'Indian benchmark indices are experiencing healthy domestic institutional liquidity.',
        observations: ['NIFTY 50 consolidated near key moving averages', 'Banking index outperforming'],
      },
      priceAnalysis: {
        summary: 'Reliance has been consolidating within a defined trading band over the 1M window.',
        trend: 'consolidating',
        observations: ['Support held near ₹1200', 'Volume contracted during consolidation'],
        volatilityContext: 'Low to moderate historical trading range',
      },
      newsAnalysis: {
        summary: 'Recent quarterly updates and telecom expansion headline corporate coverage.',
        keyEvents: [
          {
            title: 'Reliance Retail expands omnichannel footprint',
            source: 'The Economic Times',
            date: 'Recent',
            impact: 'Positive long-term revenue diversification',
            url: 'https://economictimes.indiatimes.com/example',
          },
        ],
      },
      positiveFactors: [
        { factor: 'Robust EBITDA growth', evidence: 'Q3 financial disclosure showed 12% YoY expansion' },
        'Expanding retail and digital subscriber base', // Tests string-to-object normalization!
      ],
      negativeFactors: [
        { factor: 'Refining margin volatility', evidence: 'Global gross refining margins compressed this month' },
      ],
      risks: [
        { risk: 'Capital expenditure intensity', impact: 'May delay deleveraging milestones' },
        'Regulatory policy changes', // Tests string-to-object normalization!
      ],
      conflictingSignals: [
        { signal: 'Strong fundamentals vs flat price', explanation: 'Earnings grew while stock traded rangebound' },
      ],
      scenarios: {
        positive: { description: 'Breakout above consolidation ceiling', conditions: ['Strong earnings report', 'FII inflows'] },
        neutral: { description: 'Sustained rangebound movement', conditions: ['Indecisive index cues'] },
        negative: { description: 'Retest of lower support levels', conditions: ['Broad market selloff'] },
      },
      conclusion: {
        summary: 'Reliance demonstrates resilient balance sheet strength amidst moderate sector headwinds.',
        keyEvidence: ['Steady retail earnings', 'Rangebound price support'],
        mainUncertainty: 'Global oil-to-chemicals margin trajectory',
        additionalInformationNeeded: ['Next quarter segment-wise margin breakdown'],
      },
    };

    const validated = validateAndNormalizeReport(mockAiResponse, mockPrepared);

    assert.strictEqual(validated.symbol, 'RELIANCE');
    assert.strictEqual(validated.timeframe, '1M');
    assert.strictEqual(validated.priceAnalysis.trend, 'consolidating');
    assert.strictEqual(validated.positiveFactors.length, 2);
    assert.strictEqual(typeof validated.positiveFactors[1].factor, 'string');
    assert.strictEqual(typeof validated.positiveFactors[1].evidence, 'string');
    assert.strictEqual(validated.risks.length, 2);
    assert.strictEqual(typeof validated.risks[1].risk, 'string');
    assert.strictEqual(typeof validated.risks[1].impact, 'string');
    assert.ok(validated.scenarios.positive.conditions.length >= 1);
    assert.ok(validated.conclusion.summary.length > 10);
    assert.ok(validated.sources.length > 0, 'Sources should be preserved and grounded');
  });

  // 4. Schema Validator: Resilient Normalization on Missing / Malformed Fields
  await test('Schema Validator gracefully handles missing fields and defaults without crashing', async () => {
    const mockPrepared = await prepareStockData('INFY', '1W');

    // Sparse / partially broken response
    const sparseResponse = {
      priceAnalysis: {
        trend: 'BULLISH_BREAKOUT', // Non-standard trend string
      },
      conclusion: {},
    };

    const validated = validateAndNormalizeReport(sparseResponse, mockPrepared);

    assert.strictEqual(validated.symbol, 'INFY');
    assert.strictEqual(validated.priceAnalysis.trend, 'bullish', 'Should normalize trend to valid enum');
    assert.ok(validated.marketContext.summary, 'Should generate fallback market context summary');
    assert.ok(validated.newsAnalysis.summary, 'Should generate fallback news analysis summary');
    assert.ok(validated.positiveFactors.length > 0, 'Should have fallback positive factors');
    assert.ok(validated.negativeFactors.length > 0, 'Should have fallback negative factors');
    assert.ok(validated.scenarios.positive.description, 'Should provide positive scenario fallback');
    assert.ok(validated.conclusion.summary, 'Should provide fallback conclusion');
  });

  // 5. Caching Layer
  await test('MemoryCache caches research report and serves within TTL', async () => {
    const testKey = 'ai:stock:TEST_SYM:1M';
    const mockReport: any = { symbol: 'TEST_SYM', companyName: 'Test Inc', timeframe: '1M' };

    memoryCache.set(testKey, mockReport, 60);
    const cached = memoryCache.get(testKey);

    assert.deepStrictEqual(cached, mockReport, 'Should retrieve identical cached object');
    memoryCache.delete(testKey);
    assert.strictEqual(memoryCache.get(testKey), null, 'Should return null after deletion');
  });

  // 6. Security: API Key absent from frontend production bundle
  await test('Frontend production bundle does NOT contain secret Anthropic API keys', async () => {
    const distAssetsDir = path.resolve(__dirname, '../dist/assets');
    const files = fs.readdirSync(distAssetsDir);
    const jsFiles = files.filter((f) => f.endsWith('.js'));

    assert.ok(jsFiles.length > 0, 'At least one compiled JS bundle should exist in dist/assets');

    for (const jsFile of jsFiles) {
      const content = fs.readFileSync(path.join(distAssetsDir, jsFile), 'utf-8');
      assert.ok(
        !/sk-ant-api[0-9a-zA-Z_-]{10,}/.test(content),
        `Bundle ${jsFile} must not contain live Anthropic secret key token`
      );
    }
  });

  // 7. Backend Configuration & Error Handling
  await test('isClaudeConfigured and error handling behavior when API key is unset', async () => {
    // When unset or default placeholder
    const isConfigured = isClaudeConfigured();
    const model = getClaudeModel();

    assert.strictEqual(typeof isConfigured, 'boolean');
    assert.strictEqual(typeof model, 'string');
    assert.ok(model.length > 0, 'Model name must be defined');

    const customErr = new ClaudeServiceError(
      'MISSING_API_KEY',
      'Anthropic API key is not configured',
      503
    );
    assert.strictEqual(customErr.code, 'MISSING_API_KEY');
    assert.strictEqual(customErr.statusCode, 503);
  });

  console.log(`\n========================================`);
  console.log(`Test Results: ${passed} passed, ${failed} failed`);
  console.log(`========================================\n`);

  process.exit(failed > 0 ? 1 : 0);
}

runTests();
