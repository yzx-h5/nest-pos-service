// 审核结果接口
export interface ReviewResult {
  approved: boolean;
  score: number;
  reason: string;
  suggestions?: string[];
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
}

// 产品审核数据接口
export interface ProductReviewData {
  pid: string;
  productName: string;
  describe: string;
  isPublic: boolean;
  uid: string;
}

