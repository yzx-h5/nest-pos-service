import * as Joi from 'joi';
import { ApiProperty } from '@nestjs/swagger';
import { ProductStatus } from '@/domain/product/product.types';


export class ProductModel {
  @ApiProperty({
    description: '产品ID',
    example: '12345',
  })
  pid: string;

  @ApiProperty({
    description: '应用ID',
    example: 'abc123',
    required: false,
  })
  aid?: string;

  @ApiProperty({
    description: '申请人ID',
    example: 'applicant123',
    required: false,
  })
  applicantID?: string;

  @ApiProperty({
    description: '缩略图URL',
    example: 'http://example.com/thumbnail.jpg',
    required: false,
  })
  thumbnail?: string;

  @ApiProperty({
    description: '被保险人列表',
    type: [String],
    example: ['insured1', 'insured2'],
    required: false,
  })
  insureds?: string[];

  @ApiProperty({
    description: '投保人列表',
    type: [String],
    example: ['proposer1', 'proposer2'],
    required: false,
  })
  proposers?: string[];

  @ApiProperty({
    description: '计划列表',
    type: [String],
    example: ['plan1', 'plan2'],
    required: false,
  })
  plans?: string[];

  @ApiProperty({
    description: '产品名称',
    example: 'Health Insurance plans',
    required: false,
  })
  productName?: string;

  @ApiProperty({
    description: '产品描述',
    example: '落叶捎来讯息，这是一个悲惨的时代',
    required: false,
  })
  describe?: string;

  @ApiProperty({
    description: '是否公开',
    example: true,
    required: false,
  })
  isPublic?: boolean;

  @ApiProperty({
    description: '产品状态',
    example: ProductStatus.DRAFT,
    required: false,
  })
  status?: string;

  @ApiProperty({
    description: '审核备注',
    example: '产品描述包含敏感词汇：欺诈',
    required: false,
  })
  reviewNote?: string;

  static schema = Joi.object({
    pid: Joi.string().required(),
    aid: Joi.string().optional(),
    applicantID: Joi.string().optional(),
    thumbnail: Joi.string().optional(),
    insureds: Joi.array().items(Joi.string()).optional(),
    proposers: Joi.array().items(Joi.string()).optional(),
    plans: Joi.array().items(Joi.object()).optional(),
    productName: Joi.string().optional(),
    describe: Joi.string().optional(),
    isPublic: Joi.boolean().optional(),
    status: Joi.string().valid(...Object.values(ProductStatus)).optional(),
    reviewNote: Joi.string().allow(null).optional(),
  });

  static validate(data: string): string {
    const { error, value } = this.schema.validate(data);
    if (error) {
      throw new Error(`Validation failed: ${error.message}`);
    }
    return value;
  }
}
