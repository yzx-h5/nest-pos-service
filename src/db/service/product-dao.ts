import { get } from 'lodash';
import { Model, Types } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';

import { buildRegexFilters } from '@/utils/common';
import { execDAOCommand } from '@/utils/mongo-utils';
import { RegistrationError } from '@/error/common.error';
import { ProductModel } from '@/joi-validation/model';
import { ProductStatus } from '@/domain/product/product.types';
export class ProductDAO {
  constructor(
    @InjectModel('Product') private readonly productModel: Model<ProductModel>,
  ) { }

  async upsertByPid (body: any): Promise<ProductModel> {
    const { dbData } = body;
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
    return records;
  }

  async updateByPid (body: any): Promise<ProductModel> {
    const { pid } = body;
    let records;
    const session = await this.productModel.startSession();

    await execDAOCommand(
      async () => {
        records = await this.productModel
          .findOneAndUpdate(
            { pid },
            { ...body, updateTime: new Date().toISOString() },
            { upsert: true, new: true },
          )
          .session(session)
          .exec();
      },
      '',
      this.productModel,
    );
    return records;
  }

  async query (body: any): Promise<{
    total: number;
    page: number;
    pageSize: number;
    records: ProductModel[];
    filters: object;
  }> {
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
          .aggregate(pipeline as any)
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
    return { total, page, pageSize, records, filters };
  }
  async getCollectedByUid (body: any): Promise<{
    total: number;
    page: number;
    pageSize: number;
    records: ProductModel[];
    filters: object;
  }> {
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
          .aggregate(pipeline as any)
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
    return { total, page, pageSize, records, filters };
  }

  async getByPid (body: any): Promise<ProductModel> {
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

  async delete (pid: string): Promise<any> {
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

  async verifyIdentity (body: any) {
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

  async getMyProducts(body: any): Promise<{
    total: number;
    page: number;
    pageSize: number;
    records: ProductModel[];
    filters: object;
  }> {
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
          .aggregate(pipeline as any)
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
    return { total, page, pageSize, records, filters };
  }
}
