/**
 * AI moderation 响应接口
 */
export interface AIModerationResponse {
  results: Array<{
    flagged: boolean;
    categories: {
      neutral: boolean;
      drawings: boolean;
      sexy: boolean;
      hentai: boolean;
      porn: boolean;
    };
    category_scores: {
      neutral: number;
      drawings: number;
      sexy: number;
      hentai: number;
      porn: number;
    };
  }>;
}

