import { Injectable, Logger } from '@nestjs/common';
import { AiManager } from '@/manager/ai-manager';
import { ApolloConfigService } from '@/service/apollo.service';
import { DocumentState } from '@/domain/document';
import { FileReviewData, FileReviewResult } from '@/domain/file-review';

/**
 * AI moderation 响应接口
 */
interface AIModerationResponse {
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

@Injectable()
export class FileReviewUtils {
  private readonly logger = new Logger(FileReviewUtils.name);
  private readonly aiManager: AiManager;

  constructor(private readonly configService: ApolloConfigService) {
    this.aiManager = new AiManager({
      getApolloConfig: async () => Promise.resolve({
        aiServicePath: configService.getApolloConfig().aiServicePath,
        aiToken: configService.getApolloConfig().aiToken,
        aiImageReviewerPath: configService.getApolloConfig().aiImageReviewerPath,
        aiImageReviewerToken: configService.getApolloConfig().aiImageReviewerToken,
      }),
    });
  }

  /**
   * 审核文件内容
   */
  async reviewFile(fileData: FileReviewData): Promise<FileReviewResult> {
    this.logger.log(`开始审核文件: ${fileData.docId}`);
    try {
      const config = await this.configService.getApolloConfig() as any;
      const imageUrl = `${config.fileServiceBaseUrl}/getByToken?docId=${fileData.docId}&auth-token=${config.fileServiceAuthToken}`;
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

      const aiResponse = await this.aiManager.moderations<AIModerationResponse>('', reviewRequest);

      if (!aiResponse || !aiResponse.results || !aiResponse.results[0]) {
        throw new Error('AI审核服务返回无效响应');
      }

      const result = aiResponse.results[0];
      const reviewResult = this.analyzeReviewResult(result);

      this.logger.log(`文件 ${fileData.docId} 审核完成`, {
        docId: fileData.docId,
        approved: reviewResult.approved,
        flagged: reviewResult.flagged,
        riskLevel: reviewResult.riskLevel
      });

      return reviewResult;
    } catch (error) {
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
  private analyzeReviewResult(aiResult: AIModerationResponse['results'][0]): FileReviewResult {
    const { flagged, categories, category_scores } = aiResult;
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

  getFileStateFromReview(reviewResult: FileReviewResult): DocumentState {
    if (reviewResult.approved) {
      return DocumentState.APPROVED;
    } else {
      return DocumentState.REJECTED;
    }
  }
} 