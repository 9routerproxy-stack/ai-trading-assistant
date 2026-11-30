import type {
  AIResearchReport,
  AIMarketOverviewReport,
  AIStatusResponse,
  TimeFrame,
} from '@/types';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

export interface AIServiceResult<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export class AIService {
  /**
   * Fetches backend AI engine status (configured, model, capabilities)
   */
  async getStatus(): Promise<AIStatusResponse> {
    try {
      const res = await fetch(`${API_BASE}/api/ai/status`);
      if (!res.ok) {
        throw new Error(`Status check failed: HTTP ${res.status}`);
      }
      const json = await res.json();
      return (
        json.data || {
          configured: false,
          provider: 'Anthropic Claude',
          model: 'claude-3-5-sonnet-20241022',
          capabilities: [],
        }
      );
    } catch {
      return {
        configured: false,
        provider: 'Anthropic Claude',
        model: 'claude-3-5-sonnet-20241022',
        capabilities: [],
      };
    }
  }

  /**
   * Triggers Claude AI stock research report generation
   */
  async analyzeStock(
    symbol: string,
    timeframe: TimeFrame = '1M',
    refresh: boolean = false
  ): Promise<AIServiceResult<AIResearchReport>> {
    try {
      const res = await fetch(`${API_BASE}/api/ai/analyze-stock`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          symbol: symbol.trim().toUpperCase(),
          timeframe,
          refresh,
        }),
      });

      const json = await res.json();

      if (!res.ok || !json.success) {
        return {
          success: false,
          error: json.error || {
            code: `HTTP_${res.status}`,
            message: json.message || `AI analysis failed with HTTP ${res.status}`,
          },
        };
      }

      return {
        success: true,
        data: json.data,
      };
    } catch (err: any) {
      return {
        success: false,
        error: {
          code: 'NETWORK_ERROR',
          message:
            err.message ||
            'Unable to connect to AI research backend. Please ensure the backend server is running.',
        },
      };
    }
  }

  /**
   * Triggers Claude AI market overview analysis
   */
  async analyzeMarket(
    timeframe: TimeFrame = '1D',
    refresh: boolean = false
  ): Promise<AIServiceResult<AIMarketOverviewReport>> {
    try {
      const res = await fetch(`${API_BASE}/api/ai/analyze-market`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          timeframe,
          refresh,
        }),
      });

      const json = await res.json();

      if (!res.ok || !json.success) {
        return {
          success: false,
          error: json.error || {
            code: `HTTP_${res.status}`,
            message: `Market analysis failed with HTTP ${res.status}`,
          },
        };
      }

      return {
        success: true,
        data: json.data,
      };
    } catch (err: any) {
      return {
        success: false,
        error: {
          code: 'NETWORK_ERROR',
          message:
            err.message ||
            'Unable to connect to AI research backend. Please ensure the backend server is running.',
        },
      };
    }
  }
}

export const aiService = new AIService();
