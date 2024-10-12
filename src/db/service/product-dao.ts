import { get } from 'lodash';
import { Model, Types} from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';

import { buildRegexFilters } from '@/utils/common';
import { execDAOCommand } from '@/utils/mongo-utils';
import { RegistrationError } from '@/error/common.error';
import { ProductModel } from '@/joi-validation/model';
export class ProductDAO {
  constructor(
    @InjectModel('Product') private readonly productModel: Model<ProductModel>,
  ) {}

  async upsertByPid(body: any, uid: string): Promise<ProductModel> {
    const session = await this.productModel.startSession();
    let records;
    await execDAOCommand(
      async () => {
        records = new this.productModel({
          ...body, uid, updateTime: new Date().toISOString() 
        });
        await records.save({ session });
      },
      '',
      this.productModel,
    );
    return records;
  }

  async updateByPid(body: any, uid: string): Promise<ProductModel> {
    const { pid } = body;
    const session = await this.productModel.startSession();
    let records;
    await execDAOCommand(
      async () => {
        records = await this.productModel
          .findOneAndUpdate(
            { pid },
            { ...body, uid, updateTime: new Date().toISOString() },
            { upsert: true, new: true  },
          )
          .session(session)
          .exec();
      },
      '',
      this.productModel,
    );
    return records;
  }

  async query(body: any): Promise<{
    total: number;
    page: number;
    pageSize: number;
    records: ProductModel[];
    filters: object;
  }> {
    const { page, pageSize, sortBy, sortOrder, filters = {} } = body;
    if(get(filters, '_id')) {
      filters['_id'] = new Types.ObjectId(filters['_id']);
    }
    const session = await this.productModel.startSession();

    const pipeline = [
      {
        $lookup: {
          from: 'User',
          localField: 'user',
          foreignField: 'uid',
          as: 'user',
        },
      },
      {
        $unwind: {
          path: '$user',
          preserveNullAndEmptyArrays: true, // 保留没有用户的产品
        },
      },
      {    
        $match: buildRegexFilters(filters),
      },
      {
        $group: {
          _id: '$_id', // 根据产品 ID 进行分组
          pid: { $first: '$pid' },
          aid: { $first: '$aid' },
          uid: { $first: '$uid' },
          applicantID: { $first: '$applicantID' },
          insureds: { $first: '$insureds' },
          proposers: { $first: '$proposers' },
          plans: { $first: '$plans' },
          productName: { $first: '$productName' },
          describe: { $first: '$describe' },
          createdTime: { $first: '$createdTime' },
          updateTime: { $first: '$updateTime' },
          onlineTime: { $first: '$onlineTime' },
          endTime: { $first: '$endTime' },
          thumbnail: { $first: '$thumbnail' },
          user: { // 将用户信息存储为一个对象
            $first: {
              avatar: '$user.avatar',
              realName: '$user.realName',
            },
          },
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
    let total;
    await execDAOCommand(
      async () => {
        total = await this.productModel.countDocuments().session(session);
      },
      '',
      this.productModel,
    );
    return { total, page, pageSize, records, filters };
  }

  async getByPid(pid: string): Promise<ProductModel> {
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
              localField: 'user',
              foreignField: 'uid',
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
            $project: {
              _id: 1,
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
              updateTime: 1,
              createdTime: 1,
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
  
    return record;
  }
  

  async delete(pid: string, uid: string): Promise<any> {
    let records;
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
    if (dbUid && dbUid!== uid) {
      throw new RegistrationError('Delete without permission');
    }
    await execDAOCommand(
      async () => {
        records = await this.productModel
          .deleteOne({ pid })
          .session(session)
          .exec();
      },
      '',
      this.productModel,
    );
    return records;
  }
}
