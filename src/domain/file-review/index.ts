export interface FileReviewData {
  docId: string;
  uid: string;
  fileName: string;
}

export interface FileReviewResult {
  approved: boolean;
  flagged: boolean;
  reason: string;
  categories: {
    neutral: boolean;
    drawings: boolean;
    sexy: boolean;
    hentai: boolean;
    porn: boolean;
  };
  categoryScores: {
    neutral: number;
    drawings: number;
    sexy: number;
    hentai: number;
    porn: number;
  };
  riskLevel: 'low' | 'medium' | 'high';
}