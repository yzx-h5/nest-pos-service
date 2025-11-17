import { get } from 'lodash';
import { Model, Types, PipelineStage } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { Inject, forwardRef, Logger } from '@nestjs/common';

import { buildRegexFilters } from '@/utils/common';
import { execDAOCommand } from '@/utils/mongo-utils';
import { RegistrationError } from '@/error/common.error';
import { ProductModel } from '@/joi-validation/model';
import { ProductStatus } from '@/domain/product/product.types';
import { AutoReviewProcessorService } from '@/service/auto-review.service';
import { ProductReviewData } from '@/domain/review';
import {
  UpsertProductRequest,
  UpdateProductRequest,
  QueryProductRequest,
  GetProductByPidRequest,
  VerifyIdentityRequest,
  UpdateProductStatusRequest,
  QueryProductDAOResponse,
  UpdateProductStatusData,
} from '@/domain/product/product-dao-request.types';
export class ProductDAO {
  private readonly logger = new Logger(ProductDAO.name);
  constructor(
    @InjectModel('Product') private readonly productModel: Model<ProductModel>,
    @Inject(forwardRef(() => AutoReviewProcessorService))
    private readonly autoReviewProcessor?: AutoReviewProcessorService,
  ) { }

  async upsertByPid (body: UpsertProductRequest): Promise<ProductModel> {
    const { dbData } = body;
    
    // 如果产品是公开的，自动设置状态为UNDER_REVIEW
    if (dbData.isPublic === true) {
      dbData.status = ProductStatus.UNDER_REVIEW;
      dbData.reviewNote = '';
    }
    
    const session = await this.productModel.startSession();
    let records;
    await execDAOCommand(
      async () => {
        records = new this.productModel(dbData);
        await records.save({ session });
      },
      '',
      this.productModel,
    );

    // 如果产品是公开的，添加到自动审核队列
    if (dbData.isPublic === true && records && this.autoReviewProcessor) {
      try {
        const reviewData: ProductReviewData = {
          pid: records.pid,
          productName: records.productName,
          describe: records.describe || '',
          isPublic: records.isPublic,
          uid: records.uid?.toString() || '',
        };
        
        await this.autoReviewProcessor.addProductReviewJob(reviewData, 1); // 新产品给予较高优先级
        this.logger.log(`产品 ${records.pid} 已添加到自动审核队列`);
      } catch (error) {
        this.logger.error(`添加产品 ${records.pid} 到审核队列失败:`, error);
        // 不抛出错误，避免影响产品创建流程
      }
    }

    return records;
  }

  async updateByPid (body: UpdateProductRequest): Promise<ProductModel> {
    const { pid, role, ...updateData } = body;
    let records;
    const session = await this.productModel.startSession();
    if(get(updateData, 'isPublic') === true ){
      updateData.status = ProductStatus.UNDER_REVIEW;
    } else {
      updateData.status = ProductStatus.DRAFT;
    }

    updateData.reviewNote = '';
    await execDAOCommand(
      async () => {
        records = await this.productModel
          .findOneAndUpdate(
            { pid },
            { ...updateData, updateTime: new Date().toISOString() },
            { upsert: true, new: true },
          )
          .session(session)
          .exec();
      },
      '',
      this.productModel,
    );

    // 如果产品是公开的，添加到自动审核队列
    if (records && records.isPublic === true && this.autoReviewProcessor) {
      try {
        const reviewData: ProductReviewData = {
          pid: records.pid,
          productName: records.productName,
          describe: records.describe || '',
          isPublic: records.isPublic,
          uid: records.uid?.toString() || '',
        };
        
        await this.autoReviewProcessor.addProductReviewJob(reviewData, 0); // 更新产品使用普通优先级
        this.logger.log(`产品 ${records.pid} 更新后已添加到自动审核队列`);
      } catch (error) {
        this.logger.error(`添加产品 ${records.pid} 到审核队列失败:`, error);
        // 不抛出错误，避免影响产品更新流程
      }
    }

    return records;
  }

  async query (body: QueryProductRequest): Promise<QueryProductDAOResponse> {
    const { page, pageSize, sortBy, sortOrder, filters = {}, uid } = body;
    if (get(filters, '_id')) {
      filters['_id'] = new Types.ObjectId(filters['_id']);
    }
    if (get(filters, 'uid')) {
      filters['uid'] = new Types.ObjectId(filters['uid']);
    }
    const session = await this.productModel.startSession();

    const pipeline = [
      {
        $lookup: {
          from: 'User',
          localField: 'uid',
          foreignField: '_id',
          as: 'user',
        },
      },
      {
        $unwind: {
          path: '$user',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $match: {
          ...buildRegexFilters(filters),
          isPublic: true,
          status: ProductStatus.APPROVED
        },
      },
      {
        $lookup: {
          from: 'Collect',
          localField: 'pid',
          foreignField: 'pid',
          as: 'collects',
        },
      },
      {
        $unwind: {
          path: '$collects',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $group: {
          _id: '$_id',
          pid: { $first: '$pid' },
          aid: { $first: '$aid' },
          uid: { $first: '$uid' },
          applicantID: { $first: '$applicantID' },
          insureds: { $first: '$insureds' },
          proposers: { $first: '$proposers' },
          plans: { $first: '$plans' },
          productName: { $first: '$productName' },
          createdTime: { $first: '$createdTime' },
          updateTime: { $first: '$updateTime' },
          onlineTime: { $first: '$onlineTime' },
          endTime: { $first: '$endTime' },
          thumbnail: { $first: '$thumbnail' },
          status: { $first: '$status' },
          isPublic: { $first: '$isPublic' },
          reviewNote: { $first: '$reviewNote' },
          user: {
            $first: {
              avatar: '$user.avatar',
              realName: '$user.realName',
            },
          },
          collects: { $first: '$collects.uid' },
        },
      },
      {
        $sort: { [sortBy]: sortOrder === 'asc' ? 1 : -1 },
      },
      {
        $skip: (page - 1) * pageSize,
      },
      {
        $limit: pageSize,
      },
    ];

    let records;
    await execDAOCommand(
      async () => {
        records = await this.productModel
          .aggregate(pipeline as PipelineStage[])
          .session(session)
          .exec();
      },
      '',
      this.productModel,
    );
    records = records.map(record => {
      const collectsArray = get(record, 'collects', []);
      record.collects = Array.isArray(collectsArray) && collectsArray.some((collectUid: string) => String(collectUid) === String(uid));
      return record;
    });
    let total;
    await execDAOCommand(
      async () => {
        total = await this.productModel.countDocuments({
          ...buildRegexFilters(filters),
          isPublic: true,
          status: ProductStatus.APPROVED
        }).session(session);
      },
      '',
      this.productModel,
    );
    return { total, page, pageSize, records, filters: filters as Record<string, unknown> };
  }

  async adminQueryAll (body: QueryProductRequest): Promise<QueryProductDAOResponse> {
    const { page, pageSize, sortBy, sortOrder, filters = {}, uid } = body;
    if (get(filters, '_id')) {
      filters['_id'] = new Types.ObjectId(filters['_id']);
    }
    if (get(filters, 'uid')) {
      filters['uid'] = new Types.ObjectId(filters['uid']);
    }
    const session = await this.productModel.startSession();

    const pipeline = [
      {
        $lookup: {
          from: 'User',
          localField: 'uid',
          foreignField: '_id',
          as: 'user',
        },
      },
      {
        $unwind: {
          path: '$user',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $match: {
          ...buildRegexFilters(filters),
          // 管理员可以查看所有产品，不限制 isPublic 和 status
        },
      },
      {
        $lookup: {
          from: 'Collect',
          localField: 'pid',
          foreignField: 'pid',
          as: 'collects',
        },
      },
      {
        $unwind: {
          path: '$collects',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $group: {
          _id: '$_id',
          pid: { $first: '$pid' },
          aid: { $first: '$aid' },
          uid: { $first: '$uid' },
          applicantID: { $first: '$applicantID' },
          insureds: { $first: '$insureds' },
          proposers: { $first: '$proposers' },
          plans: { $first: '$plans' },
          productName: { $first: '$productName' },
          createdTime: { $first: '$createdTime' },
          updateTime: { $first: '$updateTime' },
          onlineTime: { $first: '$onlineTime' },
          endTime: { $first: '$endTime' },
          thumbnail: { $first: '$thumbnail' },
          status: { $first: '$status' },
          isPublic: { $first: '$isPublic' },
          reviewNote: { $first: '$reviewNote' },
          user: {
            $first: {
              avatar: '$user.avatar',
              realName: '$user.realName',
            },
          },
          collects: { $first: '$collects.uid' },
        },
      },
      {
        $sort: { [sortBy]: sortOrder === 'asc' ? 1 : -1 },
      },
      {
        $skip: (page - 1) * pageSize,
      },
      {
        $limit: pageSize,
      },
    ];

    let records;
    await execDAOCommand(
      async () => {
        records = await this.productModel
          .aggregate(pipeline as PipelineStage[])
          .session(session)
          .exec();
      },
      '',
      this.productModel,
    );
    
    records = records.map(record => {
      const collectsArray = get(record, 'collects', []);
      record.collects = Array.isArray(collectsArray) && collectsArray.some((collectUid: string) => String(collectUid) === String(uid));
      return record;
    });
    
    let total;
    await execDAOCommand(
      async () => {
        total = await this.productModel.countDocuments({
          ...buildRegexFilters(filters),
          // 管理员查询全部产品，不限制条件
        }).session(session);
      },
      '',
      this.productModel,
    );
    
    return { total, page, pageSize, records, filters: filters as Record<string, unknown> };
  }

  async getCollectedByUid (body: QueryProductRequest): Promise<QueryProductDAOResponse> {
    const { page, pageSize, sortBy, sortOrder, filters = {}, uid } = body;
    if (get(filters, '_id')) {
      filters['_id'] = new Types.ObjectId(filters['_id']);
    }
    if (get(filters, 'uid')) {
      filters['uid'] = new Types.ObjectId(filters['uid']);
    }
    const session = await this.productModel.startSession();

    const pipeline = [
      {
        $lookup: {
          from: 'User',
          localField: 'uid',
          foreignField: '_id',
          as: 'user',
        },
      },
      {
        $unwind: {
          path: '$user',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $match: {
          ...buildRegexFilters(filters),
          // 添加权限检查：只能查看公开且审核通过的产品，或者是自己的产品
          $or: [
            {
              isPublic: true,
              status: ProductStatus.APPROVED
            },
            {
              uid: new Types.ObjectId(uid)
            }
          ]
        },
      },
      {
        $lookup: {
          from: 'Collect',
          localField: 'pid',
          foreignField: 'pid',
          as: 'collects',
        },
      },
      {
        $unwind: {
          path: '$collects',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $match: {
          'collects.uid': uid,
        },
      },
      {
        $group: {
          _id: '$_id',
          pid: { $first: '$pid' },
          aid: { $first: '$aid' },
          uid: { $first: '$uid' },
          applicantID: { $first: '$applicantID' },
          insureds: { $first: '$insureds' },
          proposers: { $first: '$proposers' },
          plans: { $first: '$plans' },
          productName: { $first: '$productName' },
          createdTime: { $first: '$createdTime' },
          updateTime: { $first: '$updateTime' },
          onlineTime: { $first: '$onlineTime' },
          endTime: { $first: '$endTime' },
          thumbnail: { $first: '$thumbnail' },
          status: { $first: '$status' },
          isPublic: { $first: '$isPublic' },
          reviewNote: { $first: '$reviewNote' },
          user: {
            $first: {
              avatar: '$user.avatar',
              realName: '$user.realName',
            },
          },
          collects: { $first: '$collects.uid' },
        },
      },
      {
        $sort: { [sortBy]: sortOrder === 'asc' ? 1 : -1 },
      },
      {
        $skip: (page - 1) * pageSize,
      },
      {
        $limit: pageSize,
      },
    ];

    let records;
    await execDAOCommand(
      async () => {
        records = await this.productModel
          .aggregate(pipeline as PipelineStage[])
          .session(session)
          .exec();
      },
      '',
      this.productModel,
    );
    records = records.map(record => {
      const collectsArray = get(record, 'collects', []);
      record.collects = Array.isArray(collectsArray) && collectsArray.some((collectUid: string) => String(collectUid) === String(uid));
      return record;
    });
    let total;
    await execDAOCommand(
      async () => {
        const pipeline = [
          {
            $match: {
              // 添加相同的权限检查条件
              $or: [
                {
                  isPublic: true,
                  status: ProductStatus.APPROVED
                },
                {
                  uid: new Types.ObjectId(uid)
                }
              ]
            }
          },
          {
            $lookup: {
              from: 'Collect',
              localField: 'pid',
              foreignField: 'pid',
              as: 'collects',
            },
          },
          {
            $match: {
              'collects': {
                $elemMatch: {
                  uid: uid,
                },
              },
            },
          },
          {
            $group: {
              _id: null,
              total: { $sum: 1 },
            },
          },
        ];

        const result = await this.productModel.aggregate(pipeline).session(session);

        total = result.length > 0 ? result[0].total : 0;
      },
      '',
      this.productModel,
    );
    return { total, page, pageSize, records, filters: filters as Record<string, unknown> };
  }

  async getByPid (body: GetProductByPidRequest): Promise<ProductModel | null> {
    const { pid, uid, role } = body;
    let record;
    const session = await this.productModel.startSession();

    await execDAOCommand(
      async () => {
        const records = await this.productModel.aggregate([
          {
            $match: { pid },
          },
          {
            $lookup: {
              from: 'User',
              localField: 'uid',
              foreignField: '_id',
              as: 'user',
            },
          },
          {
            $lookup: {
              from: 'Collect',
              localField: 'pid',
              foreignField: 'pid',
              as: 'collects',
            },
          },
          {
            $unwind: {
              path: '$user',
              preserveNullAndEmptyArrays: true,
            },
          },
          {
            $project: {
              _id: 1,
              uid: 1,
              pid: 1,
              user: {
                avatar: '$user.avatar',
                realName: '$user.realName',
              },
              thumbnail: 1,
              insureds: 1,
              proposers: 1,
              plans: 1,
              productName: 1,
              describe: 1,
              status: 1,
              isPublic: 1,
              reviewNote: 1,
              updateTime: 1,
              createdTime: 1,
              collects: {
                $cond: {
                  if: {
                    $gt: [
                      {
                        $size: {
                          $filter: {
                            input: '$collects',
                            as: 'collect',
                            cond: { $in: [uid, '$$collect.uid'] },
                          },
                        },
                      },
                      0,
                    ],
                  },
                  then: true,
                  else: false,
                },
              },
            },
          },
        ])
          .session(session)
          .exec();
        record = records.length > 0 ? records[0] : null;
      },
      '',
      this.productModel,
    );

    // 权限检查：确保只有以下情况可以查看产品
    // 1. 产品是公开且已审核通过的
    // 2. 当前用户是产品所有者
    // 3. 当前用户是管理员
    if (record) {
      const isAdmin = role === 'admin';
      const isOwner = record.uid && record.uid.toString() === uid.toString();
      const isPublicAndApproved = record.isPublic && record.status === ProductStatus.APPROVED;
      
      if (!isAdmin && !isOwner && !isPublicAndApproved) {
        // 如果不是管理员、不是所有者且产品不是公开已审核的，则抛出权限错误
        throw new RegistrationError('No permission to access this product');
      }
    }

    return record;
  }

  async delete (pid: string): Promise<ProductModel> {
    let records;
    const session = await this.productModel.startSession();

    await execDAOCommand(
      async () => {
        records = await this.productModel
          .findOneAndDelete({ pid })
          .session(session)
          .exec();
      },
      '',
      this.productModel,
    );
    if (!records) {
      throw new RegistrationError(`Product with pid: ${pid} not found or already deleted.`);
    }
    return records;
  }

  async verifyIdentity (body: VerifyIdentityRequest): Promise<void> {
    const { pid, uid, role } = body;
    if (role === 'admin') return;

    const session = await this.productModel.startSession();
    let dbData;
    await execDAOCommand(
      async () => {
        dbData = await this.productModel
          .findOne({ pid })
          .session(session)
          .exec();
      },
      '',
      this.productModel,
    );

    const dbUid = get(dbData, 'uid', '').toString();
    if (!dbUid) {
      throw new RegistrationError('There is no such user');
    }
    if (dbUid !== uid) {
      throw new RegistrationError('No authority to manipulate other data');
    }
  }

  async getMyProducts(body: QueryProductRequest): Promise<QueryProductDAOResponse> {
    const { page, pageSize, sortBy, sortOrder, filters = {}, uid } = body;
    if (get(filters, '_id')) {
      filters['_id'] = new Types.ObjectId(filters['_id']);
    }
    if (get(filters, 'uid')) {
      filters['uid'] = new Types.ObjectId(filters['uid']);
    }
    
    const session = await this.productModel.startSession();
    
    const pipeline = [
      {
        $match: { uid: new Types.ObjectId(uid) } // 只查询属于当前用户的产品
      },
      {
        $lookup: {
          from: 'User',
          localField: 'uid',
          foreignField: '_id',
          as: 'user',
        },
      },
      {
        $unwind: {
          path: '$user',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $match: buildRegexFilters(filters),
      },
      {
        $lookup: {
          from: 'Collect',
          localField: 'pid',
          foreignField: 'pid',
          as: 'collects',
        },
      },
      {
        $unwind: {
          path: '$collects',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $group: {
          _id: '$_id',
          pid: { $first: '$pid' },
          aid: { $first: '$aid' },
          uid: { $first: '$uid' },
          applicantID: { $first: '$applicantID' },
          insureds: { $first: '$insureds' },
          proposers: { $first: '$proposers' },
          plans: { $first: '$plans' },
          productName: { $first: '$productName' },
          createdTime: { $first: '$createdTime' },
          updateTime: { $first: '$updateTime' },
          onlineTime: { $first: '$onlineTime' },
          endTime: { $first: '$endTime' },
          thumbnail: { $first: '$thumbnail' },
          status: { $first: '$status' },
          isPublic: { $first: '$isPublic' },
          reviewNote: { $first: '$reviewNote' },
          user: {
            $first: {
              avatar: '$user.avatar',
              realName: '$user.realName',
            },
          },
          collects: { $first: '$collects.uid' },
        },
      },
      {
        $sort: { [sortBy]: sortOrder === 'asc' ? 1 : -1 },
      },
      {
        $skip: (page - 1) * pageSize,
      },
      {
        $limit: pageSize,
      },
    ];

    let records;
    await execDAOCommand(
      async () => {
        records = await this.productModel
          .aggregate(pipeline as PipelineStage[])
          .session(session)
          .exec();
      },
      '',
      this.productModel,
    );
    records = records.map(record => {
      const collectsArray = get(record, 'collects', []);
      record.collects = Array.isArray(collectsArray) && collectsArray.some((collectUid: string) => String(collectUid) === String(uid));
      return record;
    });
    
    let total;
    await execDAOCommand(
      async () => {
        total = await this.productModel.countDocuments({ uid: new Types.ObjectId(uid) }).session(session);
      },
      '',
      this.productModel,
    );
    return { total, page, pageSize, records, filters: filters as Record<string, unknown> };
  }

  async count(): Promise<number> {
    return await this.productModel.countDocuments({
      status: ProductStatus.APPROVED
    }).exec();
  }

  async updateProductStatus(body: UpdateProductStatusRequest): Promise<ProductModel> {
    const { pid, status, role, reviewNote } = body;
    
    // 只有管理员才能使用此方法
    if (role !== 'admin') {
      throw new RegistrationError('Only administrators can update product status');
    }

    let records;
    const session = await this.productModel.startSession();

    // 构建更新数据，只包含状态相关字段
    const updateData: UpdateProductStatusData = { updateTime: new Date().toISOString() };
    if (status !== undefined) updateData.status = status;
    if (reviewNote !== undefined) updateData.reviewNote = reviewNote;

    await execDAOCommand(
      async () => {
        records = await this.productModel
          .findOneAndUpdate(
            { pid },
            updateData,
            { new: true },
          )
          .session(session)
          .exec();
      },
      '',
      this.productModel,
    );

    if (!records) {
      throw new RegistrationError(`Product with pid: ${pid} not found`);
    }

    return records;
  }
}
