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
    const { pid } = body;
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
    // await execDAOCommand(
    //   async () => {
    //     records = await this.productModel
    //       .findOneAndUpdate(
    //         { pid },
    //         { ...body, uid, updateTime: new Date().toISOString() },
    //         { new: true },
    //       )
    //       .session(session)
    //       .exec();
    //   },
    //   '',
    //   this.productModel,
    // );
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
      // {
      //   $lookup: {
      //     from: 'Document',
      //     localField: 'thumbnail',
      //     foreignField: 'docId',
      //     as: 'thumbnail',
      //   },
      // },
      {    
        $match: buildRegexFilters(filters),
     },
      {
        $project: {
          pid: '$pid',
          aid: '$aid',
          uid: '$uid',
          applicantID: '$applicantID',
          insureds: '$insureds',
          proposers: '$proposers',
          plan: '$plan',
          productName: '$productName',
          describe: '$describe',
          createdTime: '$createdTime',
          updateTime: '$updateTime',
          onlineTime: '$onlineTime',
          endTime: '$endTime',
          thumbnail: '$thumbnail',
          // thumbnailString: {
          //   $concat: [
          //     'data:',
          //     { $toString: { $arrayElemAt: ['$thumbnail.type', 0] } },
          //     ';base64,',
          //     { $toString: { $arrayElemAt: ['$thumbnail.data', 0] } },
          //   ],
          // },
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
    let records;
    const session = await this.productModel.startSession();

    await execDAOCommand(
      async () => {
        records = await this.productModel
          .findOne({ pid })
          .session(session)
          .exec();
      },
      '',
      this.productModel,
    );
    return records;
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
    const dbUid = get(dbData, 'uid');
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
