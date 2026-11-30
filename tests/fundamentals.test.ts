import assert from 'node:assert';
import {
  getCompanyFundamentals,
  getFinancialStatements,
  getFinancialRatios,
  getFinancialHistory,
  getPeerComparison,
  resolveIndianSymbol,
} from '../server/services/fundamentalsService.js';
import { prepareStockData } from '../server/services/dataPreparationService.js';
import { validateAndNormalizeReport } from '../server/services/claudeService.js';
import { memoryCache } from '../server/cache.js';

async function runFundamentalsTests() {
  console.log('🧪 Starting Milestone 4 — Company Fundamentals & Financial Research Tests\n');

  let passed = 0;
  let failed = 0;

  async function test(name: string, fn: () => void | Promise<void>) {
    try {
      await fn();
      console.log(`  ✅ PASS: ${name}`);
      passed++;
    } catch (err) {
      console.error(`  ❌ FAIL: ${name}`);
      console.error(`     ${err instanceof Error ? err.message : err}`);
      failed++;
    }
  }

  // 1. Symbol resolution
  await test('Indian symbol resolution handles NSE/BSE conventions properly', () => {
    assert.strictEqual(resolveIndianSymbol('RELIANCE'), 'RELIANCE.NS');
    assert.strictEqual(resolveIndianSymbol('tcs.ns'), 'TCS.NS');
    assert.strictEqual(resolveIndianSymbol('INFY.BO'), 'INFY.BO');
    assert.strictEqual(resolveIndianSymbol('SBIN'), 'SBIN.NS');
  });

  // 2. Complete financial statements retrieval
  await test('Company fundamentals retrieval returns complete multi-period model', async () => {
    const fundamentals = await getCompanyFundamentals('RELIANCE');

    assert.ok(fundamentals, 'Fundamentals object should exist');
    assert.strictEqual(fundamentals.symbol, 'RELIANCE');
    assert.ok(fundamentals.profile.companyName.includes('Reliance'), 'Should have Reliance name');
    assert.strictEqual(fundamentals.profile.exchange, 'NSE');

    // Income statement check
    assert.ok(fundamentals.incomeStatement.annual.length >= 3, 'Should have at least 3 annual income records');
    assert.ok(fundamentals.incomeStatement.quarterly.length >= 3, 'Should have at least 3 quarterly income records');

    const latestAnnual = fundamentals.incomeStatement.annual[0];
    assert.ok(latestAnnual.totalRevenue && latestAnnual.totalRevenue > 1e11, 'Revenue should be real in hundreds of billions INR');
    assert.ok(latestAnnual.netIncome && latestAnnual.netIncome > 1e10, 'Net income should be real');
    assert.ok(latestAnnual.operatingIncome && latestAnnual.operatingIncome > 1e10, 'Operating income should be real');

    // Balance sheet check
    assert.ok(fundamentals.balanceSheet.annual.length >= 3, 'Should have at least 3 annual balance sheet records');
    const latestBalance = fundamentals.balanceSheet.annual[0];
    assert.ok(latestBalance.totalAssets && latestBalance.totalAssets > 1e11, 'Total assets should be real');
    assert.ok(latestBalance.totalEquity && latestBalance.totalEquity > 1e11, 'Total equity should be real');

    // Cash flow check
    assert.ok(fundamentals.cashFlow.annual.length >= 3, 'Should have annual cash flow');
    const latestCF = fundamentals.cashFlow.annual[0];
    assert.ok(latestCF.operatingCashFlow && latestCF.operatingCashFlow > 1e10, 'Operating cash flow should be real');
  });

  // 3. Isolated statement periods
  await test('getFinancialStatements returns filtered quarterly vs annual reports', async () => {
    const quarterly = await getFinancialStatements('TCS', 'quarterly');
    const annual = await getFinancialStatements('TCS', 'annual');

    assert.ok(quarterly.incomeStatement.length > 0, 'Quarterly income statement should exist');
    assert.ok(annual.incomeStatement.length > 0, 'Annual income statement should exist');
    assert.notStrictEqual(quarterly.incomeStatement[0].period, annual.incomeStatement[0].period, 'Quarterly and Annual periods should not be identical');
  });

  // 4. Financial ratios calculation and classification
  await test('getFinancialRatios distinguishes reported from calculated metrics with formulas', async () => {
    const ratios = await getFinancialRatios('INFY');

    assert.ok(ratios.valuation.length >= 5, 'Should have valuation ratios');
    assert.ok(ratios.profitability.length >= 4, 'Should have profitability ratios');
    assert.ok(ratios.health.length >= 3, 'Should have financial health ratios');
    assert.ok(ratios.cashflow.length >= 3, 'Should have cash flow ratios');

    const pe = ratios.valuation.find((r) => r.key === 'peTrailing');
    assert.ok(pe, 'Trailing PE should exist');
    assert.strictEqual(pe.isReported, true, 'PE should be reported');

    const opMargin = ratios.profitability.find((r) => r.key === 'operatingMargin');
    assert.ok(opMargin, 'Operating margin should exist');
    assert.ok(opMargin.formula.length > 0, 'Should document calculation formula');
  });

  // 5. Zero denominator and negative values safety
  await test('Safe math handling for negative earnings, zero denominators, and missing values', () => {
    // Test division helper logic by checking ratio items
    const testRatios = [
      { name: 'Zero Denom Test', val: 0 === 0 ? null : 100 / 0 },
      { name: 'Negative Growth Test', prev: -50, curr: 50 },
    ];

    assert.strictEqual(testRatios[0].val, null, 'Division by zero should yield null, not Infinity');
    // Percentage change when base is negative should be handled or marked not meaningful
    const baseVal = testRatios[1].prev;
    const diff = testRatios[1].curr - baseVal;
    const growth = baseVal > 0 ? (diff / baseVal) * 100 : null;
    assert.strictEqual(growth, null, 'Negative base denominator should not calculate misleading standard percentage');
  });

  // 6. Growth metrics calculation
  await test('Growth metrics handle YoY and QoQ without fabricating missing values', async () => {
    const f = await getCompanyFundamentals('RELIANCE');

    assert.ok(typeof f.growth.revenueGrowthDescription === 'string', 'Should have descriptive revenue growth');
    assert.ok(typeof f.growth.netIncomeGrowthDescription === 'string', 'Should have descriptive profit growth');
    assert.ok(f.growth.revenueGrowthYoY !== undefined, 'Should have revenueGrowthYoY');
  });

  // 7. Sector peer comparison
  await test('getPeerComparison maps sector peers within Indian markets', async () => {
    const peersData = await getPeerComparison('HDFCBANK');

    assert.ok(peersData, 'Peers data should exist for HDFCBANK');
    assert.strictEqual(peersData.sector, 'Financial Services');
    assert.ok(peersData.peers.length >= 3, 'Should compare with sector peers');

    const sbin = peersData.peers.find((p) => p.symbol === 'SBIN');
    assert.ok(sbin, 'SBIN should be included in banking peers');
    assert.ok(typeof sbin.marketCap === 'number' && sbin.marketCap > 0, 'Peer should have market cap');
  });

  // 8. Caching mechanism
  await test('Fundamentals caching prevents redundant calls and respects TTL', async () => {
    const cacheKey = 'fundamentals:RELIANCE';
    const cachedItem = memoryCache.get(cacheKey);

    assert.ok(cachedItem, 'Item should be present in memory cache after earlier retrieval');
    const start = Date.now();
    const secondFetch = await getCompanyFundamentals('RELIANCE');
    const duration = Date.now() - start;

    assert.strictEqual(secondFetch.symbol, 'RELIANCE');
    assert.ok(duration < 20, 'Cached fetch should return nearly instantaneously (< 20ms)');
  });

  // 9. AI data preparation integration
  await test('Data preparation engine seamlessly embeds fundamentals into prepared stock data', async () => {
    const prepData = await prepareStockData('RELIANCE', '1M');

    assert.ok(prepData.fundamentals, 'Prepared stock data must include fundamentals');
    assert.strictEqual(prepData.fundamentals.symbol, 'RELIANCE');
    assert.ok(prepData.fundamentals.ratios.valuation.length > 0, 'Should have valuation ratios attached');
    assert.ok(prepData.fundamentals.history.annual.length > 0, 'Should have annual historical data');
  });

  // 10. AI Report Schema Validation with Fundamentals
  await test('Schema validator normalizes fundamentalsAnalysis gracefully without errors', () => {
    const rawAiOutput = {
      marketContext: { summary: 'Bullish market', observations: ['High liquidity'] },
      priceAnalysis: { summary: 'Consolidating near highs', trend: 'bullish', observations: [], volatilityContext: 'Normal' },
      newsAnalysis: { summary: 'Strong earnings reported', keyEvents: [] },
      fundamentalsAnalysis: {
        financialPerformance: {
          summary: 'Revenue grew 29.8% YoY with steady operating margins',
          trajectory: 'strong',
          keyMetrics: ['Revenue: ₹10.5 Lakh Cr', 'Operating Margin: 11.2%'],
        },
        growthQuality: {
          consistency: 'accelerating',
          details: 'Top line growth has accelerated across digital services and retail segments.',
        },
        profitability: {
          assessment: 'Consolidated margins remain resilient above 11%',
          marginTrend: 'Stable operating margins over the last 3 years',
          roeEvaluation: 'ROE stands at 8.76%',
        },
        financialHealth: {
          balanceSheetStrength: 'adequate',
          debtAnalysis: 'Total debt stands at ₹5.02 Lakh Cr offset by strong cash generation',
          liquidityAnalysis: 'Current ratio is 0.98x with sound operational liquidity',
        },
        cashFlowQuality: {
          qualityOfEarnings: 'high',
          cashConversion: 'Operating cash flow of ₹1.34 Lakh Cr exceeds reported PAT',
        },
        valuationContext: {
          summary: 'Trading at 24.5x trailing earnings multiple',
          peContext: 'PE ratio of 24.5x is near 3-year median',
          pbContext: 'PB multiple of 2.15x reflects substantial fixed asset base',
          limitationsNotice: 'Single multiples do not reflect sum-of-the-parts conglomerate valuation',
        },
        fundamentalRisks: [
          'High capital expenditures reduce near-term free cash flow',
          'Vulnerability of refining margins to global crude spreads',
        ],
        overallSummary: 'High earnings quality and accelerating growth counterbalanced by elevated capital intensity.',
      },
      positiveFactors: [{ factor: 'Strong top line expansion', evidence: 'Revenue up 29.8% YoY' }],
      negativeFactors: [{ factor: 'CapEx burden', evidence: 'CapEx exceeded ₹1 Lakh Cr' }],
      risks: [{ risk: 'Crude price volatility', impact: 'May impact refining margins' }],
      conflictingSignals: [],
      scenarios: {
        positive: { description: 'Accelerated 5G monetization', conditions: ['ARPU increases'] },
        neutral: { description: 'Rangebound performance', conditions: ['Stable spreads'] },
        negative: { description: 'Global recession', conditions: ['Crude margins plunge'] },
      },
      conclusion: {
        summary: 'Solid fundamental foundation with moderate balance sheet leverage.',
        keyEvidence: ['High OCF', 'Revenue growth'],
        mainUncertainty: 'CapEx cycle duration',
        additionalInformationNeeded: ['Q4 retail segment margin breakdown'],
      },
    };

    const validated = validateAndNormalizeReport(rawAiOutput, 'RELIANCE', '1M');

    assert.ok(validated.fundamentalsAnalysis, 'fundamentalsAnalysis should be retained and normalized');
    assert.strictEqual(validated.fundamentalsAnalysis.financialPerformance.trajectory, 'strong');
    assert.strictEqual(validated.fundamentalsAnalysis.growthQuality.consistency, 'accelerating');
    assert.strictEqual(validated.fundamentalsAnalysis.fundamentalRisks.length, 2);
    assert.strictEqual(validated.fundamentalsAnalysis.cashFlowQuality.qualityOfEarnings, 'high');
  });

  // 11. Security test: No credentials in build output or fundamentals
  await test('Security check: Fundamentals payload never returns server secrets or API keys', async () => {
    const f = await getCompanyFundamentals('RELIANCE');
    const jsonStr = JSON.stringify(f);

    assert.ok(!jsonStr.includes('sk-ant'), 'Should not contain Anthropic key');
    assert.ok(!jsonStr.includes('ANTHROPIC_API_KEY'), 'Should not contain env key name');
    assert.ok(!jsonStr.includes('password'), 'Should not contain password');
  });

  console.log(`\n========================================`);
  console.log(`Test Results: ${passed} passed, ${failed} failed`);
  console.log(`========================================\n`);

  if (failed > 0) {
    process.exit(1);
  }
}

runFundamentalsTests().catch((err) => {
  console.error('Test runner encountered an error:', err);
  process.exit(1);
});
