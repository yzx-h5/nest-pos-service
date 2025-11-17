import { get } from 'lodash';
import { Model, Types, PipelineStage } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';

import { buildRegexFilters } from '@/utils/common';
import { execDAOCommand } from '@/utils/mongo-utils';
import { RegistrationError } from '@/error/common.error';
import { UserModel, CreateUserData } from '@/domain/user';
import { QueryTableModel } from '@/joi-validation/model';
// 更新用户参数类型
interface UpdateUserParams extends Partial<UserModel> {
  _id: string;
}

// 根据用户名或邮箱查询参数
interface GetByAggregateParams {
  username?: string;
  email?: string;
}

// 根据邮箱查询参数
interface GetByEmailParams {
  email: string;
}

// 根据ID查询参数
interface FindOneByIdParams {
  id: string;
}

// 更新密码参数
interface UpdatePassByEmailParams {
  email: string;
  password: string;
}

// 更新密码返回类型
interface UpdatePassByEmailResult {
  matchedCount: number;
  modifiedCount: number;
  acknowledged: boolean;
}

// 删除返回类型
interface DeleteResult {
  deletedCount: number;
  acknowledged: boolean;
}

// 验证身份参数
interface VerifyIdentityParams {
  uid: string;
  role?: string;
  id?: string;
  _id?: string;
}

// 查询返回类型
interface QueryResult {
  total: number;
  page: number;
  pageSize: number;
  records: UserModel[];
  filters: Record<string, unknown>;
}

export class UserDAO {
  constructor(
    @InjectModel('User') private readonly userModel: Model<UserModel>,
  ) { }

  async create (body: CreateUserData): Promise<UserModel> {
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
    return records.toObject();
  }

  async updateById (body: UpdateUserParams): Promise<UserModel> {
    const { _id } = body;
    const session = await this.userModel.startSession();
    let records;
    await execDAOCommand(
      async () => {
        records = await this.userModel
          .findOneAndUpdate(
            { _id },
            { ...body, updateTime: new Date().toISOString() },
            { upsert: true, new: true },
          )
          .session(session)
          .exec();
      },
      '',
      this.userModel,
    );
    return records;
  }

  async getById (id: string): Promise<UserModel> {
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

  async getByAggregate (body: GetByAggregateParams): Promise<UserModel> {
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
          realName: '$realName',
          avatar: '$avatar',
          mobile: '$mobile',
          shippingAddress: '$shippingAddress',
          status: '$status',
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

  async getByEmail (body: GetByEmailParams): Promise<UserModel> {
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

  async findOneById (body: FindOneByIdParams): Promise<UserModel> {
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

  async upsertByEmail (body: CreateUserData): Promise<UserModel> {
    const { username, email, avatar, password, role, realName } = body;

    const session = await this.userModel.startSession();

    let records;
    await execDAOCommand(
      async () => {
        records = await this.userModel
          .findOneAndUpdate(
            { email },
            { $set: { username, avatar, password, role, realName } },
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

  async updatePassByEmail (body: UpdatePassByEmailParams): Promise<UpdatePassByEmailResult> {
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

  async query (body: QueryTableModel): Promise<QueryResult> {
    const { page, pageSize, sortBy, sortOrder, filters = {} } = body;
    const processedFilters: Record<string, unknown> = { ...filters } as Record<string, unknown>;
    if (get(processedFilters, '_id')) {
      processedFilters['_id'] = new Types.ObjectId(processedFilters['_id'] as string);
    }
    const session = await this.userModel.startSession();

    const pipeline = [
      {
        $match: buildRegexFilters(processedFilters),
      },
      {
        $group: {
          _id: '$_id',
          avatar: { $first: '$avatar' },
          username: { $first: '$username' },
          email: { $first: '$email' },
          realName: { $first: '$realName' },
          role: { $first: '$role' },
          status: { $first: '$status' },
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
          .aggregate(pipeline as PipelineStage[])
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
    return { total, page, pageSize, records, filters: processedFilters };
  }

  async deleteById (id: string): Promise<DeleteResult> {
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

  async verifyIdentity (body: VerifyIdentityParams): Promise<void> {
    const { uid, role } = body;
    if (role === 'admin') return;

    const session = await this.userModel.startSession();
    let dbData;
    await execDAOCommand(
      async () => {
        dbData = await this.userModel
          .findOne({ _id: get(body, 'id') || get(body, '_id') })
          .session(session)
          .exec();
      },
      '',
      this.userModel,
    );

    const dbUid = get(dbData, '_id', '').toString();
    if (!dbUid) {
      throw new RegistrationError('There is no such user');
    }
    if (dbUid !== uid) {
      throw new RegistrationError('No authority to manipulate other data');
    }
  }

  async count(): Promise<number> {
    return await this.userModel.countDocuments().exec();
  }
}
