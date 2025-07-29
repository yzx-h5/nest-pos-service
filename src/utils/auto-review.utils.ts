import { get } from 'lodash';
import { Injectable, Logger } from '@nestjs/common';
import { ProductStatus } from '@/domain/product/product.types';
import { AiManager } from '@/manager/ai-manager';
import { ApolloConfigService } from '@/service/apollo.service';

export interface ReviewResult {
  approved: boolean;
  score: number;
  reason: string;
  suggestions?: string[];
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
}

export interface ProductReviewData {
  pid: string;
  productName: string;
  describe: string;
  isPublic: boolean;
  uid: string;
}

@Injectable()
export class AutoReviewUtils extends AiManager {
  private readonly logger = new Logger(AutoReviewUtils.name);

  constructor(private readonly configService: ApolloConfigService) {
    super(configService);
  }

  /**
   * 自动审核产品
   */
  async reviewProduct(productData: ProductReviewData): Promise<ReviewResult> {
    this.logger.log(`开始自动审核产品: ${productData.pid}`);

    // 1. 基础规则检查
    const basicCheck = this.performBasicChecks(productData);
    if (!basicCheck.passed) {
      return {
        approved: false,
        score: 20,
        reason: basicCheck.reason,
        riskLevel: 'HIGH'
      };
    }

    // 2. AI内容审核 - 必须成功才能继续
    const aiReview = await this.performAIReview(productData);
    
    // 3. 综合评分
    const finalResult = this.calculateFinalScore(basicCheck, aiReview);
    
    this.logger.log(`产品 ${productData.pid} 审核完成, 分数: ${finalResult.score}, 结果: ${finalResult.approved ? '通过' : '拒绝'}`);
    
    return finalResult;
  }

  /**
   * 基础规则检查
   */
  private performBasicChecks(productData: ProductReviewData): { passed: boolean; reason: string; score: number } {
    // 检查产品名称
    if (!productData.productName || productData.productName.trim().length < 2) {
      return { passed: false, reason: '产品名称过短或为空', score: 0 };
    }

    if (productData.productName.length > 100) {
      return { passed: false, reason: '产品名称过长', score: 0 };
    }

    // 检查描述
    if (!productData.describe || productData.describe.trim().length < 0) {
      return { passed: false, reason: '产品描述过短或为空', score: 0 };
    }

    // 检查敏感词
    const sensitiveWords = this.getSensitiveWords();
    const content = (productData.productName + ' ' + productData.describe).toLowerCase();
    
    for (const word of sensitiveWords) {
      if (content.includes(word.toLowerCase())) {
        return { passed: false, reason: `包含敏感词汇: ${word}`, score: 0 };
      }
    }

    return { passed: true, reason: '基础检查通过', score: 60 };
  }

  /**
   * AI内容审核
   */
  private async performAIReview(productData: ProductReviewData): Promise<{ score: number; reason: string; suggestions: string[] }> {
    try {
      const prompt = this.buildReviewPrompt(productData);
      this.logger.log(`构建的AI审核提示词: ${prompt}`);
      
      this.logger.log(`开始调用AI服务...`);
      const response = await this.completions('/completions', {
        messages:[
           {
              role:'user',
              content:'我会提供一些内容，帮我审核有没有违规内容'
           },
           {
            role:'user',
            content:prompt
          }
          ],
          stream:false,
          max_tokens:512,
          temperature:0.7,
          top_p:0.7,
          top_k:50
      });
      this.logger.log(`AI服务调用成功，开始解析响应`);
      const result = this.parseAIResponse(response);
      this.logger.log(`AI审核解析完成: ${JSON.stringify(result)}`);
      return result;
    } catch (error) {
      this.logger.error(`AI审核服务调用失败: ${error.message}`);
      this.logger.error(`完整错误信息: ${error.stack}`);
      // AI接口挂了，抛出错误让上层处理
      throw new Error(`AI审核服务不可用: ${error.message}`);
    }
  }

  /**
   * 移除文本中的base64数据
   */
  private removeBase64Data(text: string): string {
    if (!text) return text;
    
    // 移除 data URL 格式的 base64 (如: data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA...)
    let cleanedText = text.replace(/data:[^;]+;base64,[A-Za-z0-9+/=]+/g, '[图片]');
    
    // 移除独立的长串 base64 字符串 (长度超过100且主要由base64字符组成)
    cleanedText = cleanedText.replace(/\b[A-Za-z0-9+/]{100,}={0,2}\b/g, '[数据]');
    
    // 移除包含大量base64字符的行 (超过80%是base64字符且长度>50)
    const lines = cleanedText.split('\n');
    const filteredLines = lines.filter(line => {
      if (line.length <= 50) return true;
      const base64Chars = (line.match(/[A-Za-z0-9+/=]/g) || []).length;
      const ratio = base64Chars / line.length;
      return ratio < 0.8; // 如果base64字符占比小于80%，保留这一行
    });
    
    cleanedText = filteredLines.join('\n');
    
    // 清理多余的空行
    cleanedText = cleanedText.replace(/\n\s*\n\s*\n/g, '\n\n');
    
    return cleanedText.trim();
  }

  /**
   * 构建AI审核提示词
   */
  private buildReviewPrompt(productData: ProductReviewData): string {
    // 清理产品描述中的base64数据
    const cleanedDescribe = this.removeBase64Data(productData.describe);
    
    return `
      请审核以下产品信息：

      产品名称：${productData.productName}
      产品描述：${cleanedDescribe}
      是否公开：${productData.isPublic ? '是' : '否'}

      请从以下几个方面进行评估：
      1. 内容合规性（是否包含违法违规内容）
      2. 信息准确性（是否存在夸大宣传）
      3. 描述完整性（信息是否充分）
      4. 语言规范性（是否使用规范用语）

      请直接返回JSON格式的审核结果，不要包含任何其他文本或说明：
      {
        "score": 分数(0-100),
        "approved": 是否通过(true/false),
        "reason": "审核原因",
        "suggestions": ["改进建议1", "改进建议2"],
        "riskLevel": "风险等级(LOW/MEDIUM/HIGH)"
      }
      `;
     }
  /**
   * 解析AI响应
   */
  private parseAIResponse(response: any): { score: number; reason: string; suggestions: string[] } {
    try {
      this.logger.log(`开始解析AI响应: ${JSON.stringify(response)}`);
      
      const content = get(response, 'choices.0.message.content')
      this.logger.log(`提取的content: ${content}`);
      
      if (!content) {
        throw new Error('AI响应格式错误');
      }

      // 尝试提取JSON部分
      let jsonContent = content;
      
      // 如果内容包含 ```json 和 ``` 标记，提取其中的JSON
      const jsonMatch = content.match(/```json\s*([\s\S]*?)\s*```/);
      if (jsonMatch) {
        jsonContent = jsonMatch[1].trim();
        this.logger.log(`提取的JSON内容: ${jsonContent}`);
      } else {
        // 尝试直接查找JSON对象
        const jsonObjectMatch = content.match(/\{[\s\S]*\}/);
        if (jsonObjectMatch) {
          jsonContent = jsonObjectMatch[0];
          this.logger.log(`提取的JSON对象: ${jsonContent}`);
        }
      }

      // 尝试解析JSON
      this.logger.log(`尝试解析JSON: ${jsonContent}`);
      const parsed = JSON.parse(jsonContent);
      this.logger.log(`AI审核结果: ${JSON.stringify(parsed)}`);
      
      return {
        score: Math.max(0, Math.min(100, parsed.score || 70)),
        reason: parsed.reason || 'AI审核完成',
        suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions : []
      };
    } catch (error) {
      this.logger.warn(`解析AI响应失败: ${error.message}`);
      this.logger.warn(`完整错误信息: ${error.stack}`);
      return {
        score: 70,
        reason: '无法解析AI审核结果，使用默认评分',
        suggestions: []
      };
    }
  }

  /**
   * 计算最终分数
   */
  private calculateFinalScore(
    basicCheck: { score: number; reason: string },
    aiReview: { score: number; reason: string; suggestions: string[] }
  ): ReviewResult {
    // 基础检查占30%，AI审核占70% - AI审核权重更高
    const finalScore = Math.round(basicCheck.score * 0.3 + aiReview.score * 0.7);
    
    // 确定风险等级
    let riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
    if (finalScore >= 80) {
      riskLevel = 'LOW';
    } else if (finalScore >= 60) {
      riskLevel = 'MEDIUM';
    } else {
      riskLevel = 'HIGH';
    }

    // 确定是否通过 - 只有AI审核通过且总分>=70才自动通过
    const approved = aiReview.score >= 70 && finalScore >= 70;
    
    let reason = '';
    if (approved) {
      reason = '自动审核通过';
    } else if (finalScore >= 60) {
      reason = `需要人工审核: ${aiReview.reason}`;
    } else {
      reason = `自动审核不通过: ${aiReview.reason}`;
    }

    return {
      approved,
      score: finalScore,
      reason,
      suggestions: aiReview.suggestions,
      riskLevel
    };
  }

  /**
   * 获取敏感词列表
   */
  private getSensitiveWords(): string[] {
    return [
      // 违法词汇
      '欺诈', '诈骗', '洗钱', '非法', '违法', '犯罪', '黑客', '盗取', '窃取', '伪造', 
      '假冒', '冒充', '套取', '骗取', '虚假', '造假', '假货', '仿制', '盗版',
      
      // 夸大宣传
      '100%保证', '零风险', '绝对收益', '保本保息', '稳赚不赔', '日赚万元', 
      '月入十万', '一夜暴富', '躺赚', '轻松赚钱', '快速致富', '天天分红',
      '高额回报', '超高收益', '无风险投资', '包赚', '必赚', '保证盈利',
      '秒到账', '立即提现', '当天回本', '翻倍收益', '十倍收益',
      
      // 误导性词汇
      '政府推荐', '央行批准', '国家支持', '官方认证', '国家项目', '政策扶持',
      '内幕消息', '独家渠道', '特殊关系', '权威专家', '知名机构', '官方合作',
      '央企背景', '国企投资', '政府担保', '银行托管', '监管认可',
      
      // 金融风险词汇
      '现金贷', '套路贷', '校园贷', '裸贷', '高利贷', '放贷', '借贷',
      '融资租赁', '资金盘', '互助盘', '拆分盘', '消费返利', '积分返现',
      '虚拟货币', '数字货币', '区块链投资', '挖矿', '炒币',
      
      // 传销相关
      '传销', '直销', '多层次营销', '人头费', '入门费', '拉人头', '下线',
      '团队计酬', '层级返利', '发展下级', '推荐奖', '团队奖', '静态收益',
      '动态收益', '复利', '倍增', '裂变',
      
      // 违规内容
      '赌博', '色情', '暴力', '毒品', '枪支', '爆炸', '恐怖', '血腥',
      '自杀', '自残', '邪教', '迷信', '封建', '政治', '反动', '分裂',
      '民族仇恨', '宗教极端', '历史虚无',
      
      // 医疗违规
      '包治百病', '神药', '特效药', '偏方', '祖传秘方', '无副作用',
      '快速减肥', '丰胸', '壮阳', '性保健', '治愈', '根治', '断根',
      
      // 教育培训违规
      '保过', '包过', '内部资料', '考前答案', '真题泄露', '枪手',
      '代考', '包分配', '保就业', '名校保录',
      
      // 其他敏感词
      '刷单', '刷信誉', '刷好评', '删差评', '虚假评价', '代刷',
      '外挂', '作弊器', '破解版', '免费版', '盗号', '账号交易'
    ];
  }

  /**
   * 根据审核结果确定产品状态
   */
  getProductStatusFromReview(reviewResult: ReviewResult): ProductStatus {
    if (reviewResult.approved) {
      return ProductStatus.APPROVED;
    } else if (reviewResult.score >= 60) {
      return ProductStatus.UNDER_REVIEW; // 需要人工审核
    } else {
      return ProductStatus.REJECTED; // AI审核不通过，直接拒绝
    }
  }
} 