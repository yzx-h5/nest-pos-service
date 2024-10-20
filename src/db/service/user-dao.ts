import { get } from 'lodash';
import { Model, Types} from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';

import { buildRegexFilters } from '@/utils/common';
import { execDAOCommand } from '@/utils/mongo-utils';
import { RegistrationError } from '@/error/common.error';
import { UserModel } from '@/db/schema/user.schema';
export class UserDAO {
  constructor(
    @InjectModel('User') private readonly userModel: Model<UserModel>,
  ) {}

  async create(body: any): Promise<UserModel> {
    const { email, username, password } = body;
    const session = await this.userModel.startSession();
    let records;
    await execDAOCommand(
      async () => {
        records = new this.userModel({
          email,
          username,
          password,
        });
        await records.save({ session });
      },
      '',
      this.userModel,
    );
    return records.save();
  }

  async updateByUserName(body: any, uid: string): Promise<UserModel> {
    const { username } = body;
    const session = await this.userModel.startSession();
    let dbData;
    await execDAOCommand(
      async () => {
        dbData = await this.userModel
          .findOne({ username })
          .session(session)
          .exec();
      },
      '',
      this.userModel,
    );

    const dbUid = get(dbData, '_id');
    if (!dbUid) {
      throw new RegistrationError('There is no such user');
    }
    if (dbUid.toString()!== uid) {
      throw new RegistrationError('Update without permission');
    }

    let records;
    await execDAOCommand(
      async () => {
        records = await this.userModel
          .findOneAndUpdate(
            { username },
            { ...body, updateTime: new Date().toISOString() },
            { upsert: true, new: true  },
          )
          .session(session)
          .exec();
      },
      '',
      this.userModel,
    );
    return records;
  }


  async getById(id: string): Promise<UserModel> {
    let records;
    const session = await this.userModel.startSession();
    await execDAOCommand(
      async () => {
        records = await this.userModel.findById(id).session(session).exec();
      },
      '',
      this.userModel,
    );
    return records;
  }

  async getByAggregate(body: any): Promise<UserModel> {
    const { username, email } = body;
    const session = await this.userModel.startSession();
    let records;
    const match = username ? { username } : { email };
    const pipeline = [
      {
        $project: {
          _id: '$_id',
          email: '$email',
          role: '$role',
          username: '$username',
          password: '$password',
          uiSecItemList: '$uiSecItemList',
          realName: '$realName',
          avatar: '$avatar',
          mobile: '$mobile',
          shippingAddress: '$shippingAddress',
          createdTime: '$createdTime',
          updateTime: '$updateTime',
        },
      },
    ];
    await execDAOCommand(
      async () => {
        records = await this.userModel
          .aggregate([{ $match: match }, ...pipeline])
          .session(session)
          .exec();
      },
      '',
      this.userModel,
    );
    return records;
  }

  async getByUsername(body: any): Promise<UserModel> {
    const { username } = body;
    const session = await this.userModel.startSession();

    let records;
    await execDAOCommand(
      async () => {
        records = await this.userModel
          .findOne({ username })
          .session(session)
          .exec();
      },
      '',
      this.userModel,
    );
    return records;
  }

  async getByEmail(body: any): Promise<UserModel> {
    const { email } = body;
    const session = await this.userModel.startSession();

    let records;
    await execDAOCommand(
      async () => {
        records = await this.userModel
          .findOne({ email })
          .session(session)
          .exec();
      },
      '',
      this.userModel,
    );
    return records;
  }

  async findOneByID(body: any): Promise<UserModel> {
    const { id } = body;
    const session = await this.userModel.startSession();

    let records;
    await execDAOCommand(
      async () => {
        records = await this.userModel
          .findOne({ _id: id })
          .session(session)
          .exec();
      },
      '',
      this.userModel,
    );
    return records;
  }

  async addUiSecItemListByID(body: any): Promise<UserModel> {
    const { id, uiSecItemList } = body;
    const session = await this.userModel.startSession();

    let records;
    await execDAOCommand(
      async () => {
        records = await this.userModel
          .findOneAndUpdate(
            { _id: id },
            { $addToSet: { uiSecItemList: { $each: uiSecItemList } } },
            { new: true, session },
          )
          .session(session)
          .exec();
      },
      '',
      this.userModel,
    );
    return records;
  }

  async deleteUiSecItemListByID(body: any): Promise<UserModel> {
    const { id, uiSecItemList } = body;
    const session = await this.userModel.startSession();

    let records;
    await execDAOCommand(
      async () => {
        records = await this.userModel
          .findOneAndUpdate(
            { _id: id },
            { $pull: { uiSecItemList: { $in: uiSecItemList } } },
            { new: true, session },
          )
          .session(session)
          .exec();
      },
      '',
      this.userModel,
    );
    return records;
  }

  async upsertByEmail(body: any): Promise<UserModel> {
    const { username, email, avatar, password, role, uiSecItemList, realName} = body;
    
    const session = await this.userModel.startSession();

    let records;
    await execDAOCommand(
      async () => {
        records = await this.userModel
          .findOneAndUpdate(
            { email },
            { $set: { username, avatar, password, role, uiSecItemList, realName } },
            { new: true, upsert: true },
          )
          .session(session)
          .exec();
      },
      '',
      this.userModel,
    );
    return records;
  }

  async updatePassByEmail(body: any): Promise<any> {
    const { email, password } = body;
    const session = await this.userModel.startSession();

    let records;
    await execDAOCommand(
      async () => {
        records = await this.userModel
          .updateOne(
            { email },
            { $set: { password } }
          )
          .session(session)
          .exec();
      },
      '',
      this.userModel,
    );
    return records;
  }

  async query(body: any): Promise<{
    total: number;
    page: number;
    pageSize: number;
    records: UserModel[];
    filters: object;
  }> {
    const { page, pageSize, sortBy, sortOrder, filters = {} } = body;
    if(get(filters, '_id')) {
      filters['_id'] = new Types.ObjectId(filters['_id']);
    }
    const session = await this.userModel.startSession();

    const pipeline = [
      {    
        $match: buildRegexFilters(filters),
      },
      {
        $group: {
          _id: '$_id',
          avatar: { $first: '$avatar' },
          username: { $first: '$username' },
          email: { $first: '$email' },
          realName: { $first: '$realName' },
          role: { $first: '$role' },
          uiSecItemList: { $first: '$uiSecItemList' },
          createdTime: { $first: '$createdTime' },
          updateTime: { $first: '$updateTime' },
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
        records = await this.userModel
          .aggregate(pipeline as any)
          .session(session)
          .exec();
      },
      '',
      this.userModel,
    );
    let total;
    await execDAOCommand(
      async () => {
        total = await this.userModel.countDocuments().session(session);
      },
      '',
      this.userModel,
    );
    return { total, page, pageSize, records, filters };
  }

  async deleteById(id: string): Promise<any> {
    const session = await this.userModel.startSession();
    let records;
    await execDAOCommand(
      async () => {
        records = await this.userModel
          .deleteOne({ _id: id })
          .session(session)
          .exec();
      },
      '',
      this.userModel,
    );
    return records;
  }

  async verifyIdentity(body: any, uid: string, role: string) {
    const id = get(body, 'id');
    const username = get(body, 'username');
    const findCondition = id ? { _id: id } : { username }
    const session = await this.userModel.startSession();
    if( role !== 'admin') {
      let dbData;
      await execDAOCommand(
        async () => {
          dbData = await this.userModel
            .findOne(findCondition)
            .session(session)
            .exec();
        },
        '',
        this.userModel,
      );
      const dbUid = get(dbData, '_id', '').toString();
      if (dbUid && dbUid!== uid) {
        throw new RegistrationError('no authority to manipulate other data');
      }
    }
  }
}
