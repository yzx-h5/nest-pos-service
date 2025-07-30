import { Injectable, Logger } from '@nestjs/common';
import { AiManager } from '@/manager/ai-manager';
import { ApolloConfigService } from '@/service/apollo.service';
import { DocumentState } from '@/db/schema/file.schema';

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

@Injectable()
export class FileReviewUtils {
  private readonly logger = new Logger(FileReviewUtils.name);
  private readonly aiManager: AiManager;

  constructor(private readonly configService: ApolloConfigService) {
    this.aiManager = new AiManager(configService);
  }

  /**
   * 审核文件内容
   */
  async reviewFile(fileData: FileReviewData): Promise<FileReviewResult> {
    this.logger.log(`开始审核文件: ${fileData.docId}`);

              try {
       // 构建图片访问URL
        const imageUrl = `https://reactnest.asia/api/file/getByToken?docId=${fileData.docId}&auth-token=1q2w3e4r5t6y7u8i9o0p1`;

       // 调用AI审核接口
       const reviewRequest = {
         input: [
           {
             type: "image_url",
             image_url: {
               url: imageUrl
             }
           }
         ],
         model: "nsfw-classifier"
       };

       const aiResponse = await this.aiManager.moderations<any>('', reviewRequest);
      
      if (!aiResponse || !aiResponse.results || !aiResponse.results[0]) {
        throw new Error('AI审核服务返回无效响应');
      }

      const result = aiResponse.results[0];
      
      // 分析审核结果
      const reviewResult = this.analyzeReviewResult(result);
      
      this.logger.log(`文件 ${fileData.docId} 审核完成`, {
        docId: fileData.docId,
        approved: reviewResult.approved,
        flagged: reviewResult.flagged,
        riskLevel: reviewResult.riskLevel
      });

      return reviewResult;
    } catch (error) {
      // 安全的错误日志记录，避免循环引用
      const errorInfo = {
        message: error.message,
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data
      };
      this.logger.error(`文件审核失败: ${fileData.docId}`, errorInfo);
      throw error;
    }
  }

  /**
   * 分析AI审核结果
   */
  private analyzeReviewResult(aiResult: any): FileReviewResult {
    const { flagged, categories, category_scores } = aiResult;

    // 基于分数判断风险等级
    let riskLevel: 'low' | 'medium' | 'high' = 'low';
    let approved = true;
    let reason = '图片内容正常';
    if (flagged || categories.porn || categories.hentai) {
      approved = false;
      reason = '图片包含不适宜内容';
      riskLevel = 'high';
    } else if (categories.sexy) {
      approved = false;
      reason = '图片包含性感内容';
      riskLevel = 'high';
    }
    return {
      approved,
      flagged,
      reason,
      categories,
      categoryScores: category_scores,
      riskLevel
    };
  }

  /**
   * 根据审核结果获取文件状态
   */
  getFileStateFromReview(reviewResult: FileReviewResult): DocumentState {
    if (reviewResult.approved) {
      return DocumentState.APPROVED;
    } else {
      return DocumentState.REJECTED;
    }
  }
} 