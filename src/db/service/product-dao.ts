import { get, toString, isArray } from 'lodash';
import { Model, Types, PipelineStage } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { Inject, forwardRef, Logger } from '@nestjs/common';

import { buildRegexFilters } from '@/utils/common';
import { execDAOCommand } from '@/utils/mongo';
import { RegistrationError } from '@/error/common.error';
import { ProductModel } from '@/joi-validation/model';
import { ProductStatus } from '@/domain/product/product.types';
import { AutoReviewProcessorService } from '@/service/auto-review.service';
import { ProductReviewData } from '@/domain/review';
import { RoleCode } from '@/domain/permissions';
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
    if (dbData.isPublic === true) {
      dbData.status = ProductStatus.UNDER_REVIEW;
      dbData.reviewNote = '';
    }
    
    let records;
    await execDAOCommand(
      async () => {
        records = new this.productModel(dbData);
        await records.save();
      },
      '',
      this.productModel,
      true,
    );

    // 如果产品是公开的，添加到自动审核队列
    if (dbData.isPublic === true && records && this.autoReviewProcessor) {
      try {
        const reviewData: ProductReviewData = {
          pid: records.pid,
          productName: records.productName,
          describe: records.describe || '',
          isPublic: records.isPublic,
          uid: toString(records.uid) || '',
        };
        
        await this.autoReviewProcessor.addProductReviewJob(reviewData, 1);
        this.logger.log(`产品 ${records.pid} 已添加到自动审核队列`);
      } catch (error) {
        this.logger.error(`添加产品 ${records.pid} 到审核队列失败:`, error);
      }
    }

    return records;
  }

  async updateByPid (body: UpdateProductRequest): Promise<ProductModel> {
    const { pid, role, ...updateData } = body;
    let records;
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
          .exec();
      },
      '',
      this.productModel,
      true,
    );

    // 如果产品是公开的，添加到自动审核队列
    if (records && records.isPublic === true && this.autoReviewProcessor) {
      try {
        const reviewData: ProductReviewData = {
          pid: records.pid,
          productName: records.productName,
          describe: records.describe || '',
          isPublic: records.isPublic,
          uid: toString(records.uid) || '',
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
        }).exec();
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
        }).exec();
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

        const result = await this.productModel.aggregate(pipeline).exec();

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
      const roles = isArray(role) ? role : [role];
      const isAdmin = roles.includes(RoleCode.SUPER_ADMIN) || roles.includes(RoleCode.ADMIN);
      const isOwner = record.uid && toString(record.uid) === toString(uid);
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

    await execDAOCommand(
      async () => {
        records = await this.productModel
          .findOneAndDelete({ pid })
          .exec();
      },
      '',
      this.productModel,
      true,
    );
    if (!records) {
      throw new RegistrationError(`Product with pid: ${pid} not found or already deleted.`);
    }
    return records;
  }

  async verifyIdentity (body: VerifyIdentityRequest): Promise<void> {
    const { pid, uid, role } = body;
    const roles = isArray(role) ? role : [role];
    if (roles.includes(RoleCode.SUPER_ADMIN) || roles.includes(RoleCode.ADMIN)) return;

    let dbData;
    await execDAOCommand(
      async () => {
        dbData = await this.productModel
          .findOne({ pid })
          .exec();
      },
      '',
      this.productModel,
    );

    const dbUid = toString(get(dbData, 'uid', ''));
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
        total = await this.productModel.countDocuments({ uid: new Types.ObjectId(uid) }).exec();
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
    const roles = isArray(role) ? role : [role];
    if (!roles.includes(RoleCode.SUPER_ADMIN) && !roles.includes(RoleCode.ADMIN)) {
      throw new RegistrationError('Only administrators can update product status');
    }

    let records;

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
          .exec();
      },
      '',
      this.productModel,
      true,
    );

    if (!records) {
      throw new RegistrationError(`Product with pid: ${pid} not found`);
    }

    return records;
  }
}
