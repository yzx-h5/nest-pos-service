import { get, isArray } from 'lodash';
import { Model, Types, PipelineStage } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';

import { buildRegexFilters } from '@/utils/common';
import { execDAOCommand } from '@/utils/mongo';
import { RegistrationError } from '@/error/common.error';
import { UserModel, CreateUserData } from '@/domain/user';
import { RoleCode } from '@/domain/permissions';
import { QueryTableModel } from '@/joi-validation/model';
import {
  UpdateUserParams,
  GetByAggregateParams,
  GetByEmailParams,
  FindOneByIdParams,
  UpdatePassByEmailParams,
  UpdatePassByEmailResult,
  DeleteResult,
  VerifyIdentityParams,
  QueryResult,
} from '../../types/user-dao.types';

export class UserDAO {
  constructor(
    @InjectModel('User') private readonly userModel: Model<UserModel>,
  ) { }

  async create (body: CreateUserData): Promise<UserModel> {
    const { email, username, password } = body;
    let records;
    await execDAOCommand(
      async () => {
        records = new this.userModel({
          email,
          username,
          password,
        });
        await records.save();
      },
      '',
      this.userModel,
      true,
    );
    return records.toObject();
  }

  async updateById (body: UpdateUserParams): Promise<UserModel> {
    const { _id } = body;
    let records;
    await execDAOCommand(
      async () => {
        records = await this.userModel
          .findOneAndUpdate(
            { _id },
            { ...body, updateTime: new Date().toISOString() },
            { upsert: true, new: true },
          )
          .exec();
      },
      '',
      this.userModel,
      true,
    );
    return records;
  }

  async getById (id: string): Promise<UserModel> {
    let records;
    await execDAOCommand(
      async () => {
        records = await this.userModel.findById(id).exec();
      },
      '',
      this.userModel,
    );
    return records;
  }

  async getByAggregate (body: GetByAggregateParams): Promise<UserModel> {
    const { username, email } = body;
    let records;
    const match = username ? { username } : { email };
    const pipeline = [
      { $match: match },
      {
        $lookup: {
          from: 'UserRole',
          localField: '_id',
          foreignField: 'userId',
          as: 'userRoles',
          pipeline: [
            { $match: { status: 'active' } },
            {
              $lookup: {
                from: 'Role',
                localField: 'roleId',
                foreignField: 'id',
                as: 'roleDetail',
              },
            },
            { $unwind: { path: '$roleDetail', preserveNullAndEmptyArrays: false } },
          ],
        },
      },
      {
        $project: {
          _id: 1,
          email: 1,
          username: 1,
          password: 1,
          realName: 1,
          avatar: 1,
          mobile: 1,
          shippingAddress: 1,
          status: 1,
          createdTime: 1,
          updateTime: 1,
          role: {
            $map: {
              input: '$userRoles.roleDetail',
              as: 'role',
              in: '$$role.roleCode',
            },
          },
        },
      },
    ];
    await execDAOCommand(
      async () => {
        records = await this.userModel
          .aggregate([{ $match: match }, ...pipeline])
          .exec();
      },
      '',
      this.userModel,
    );
    return records;
  }

  async getByEmail (body: GetByEmailParams): Promise<UserModel> {
    const { email } = body;
    let records;
    const pipeline = [
      {
        $lookup: {
          from: 'UserRole',
          localField: '_id',
          foreignField: 'userId',
          as: 'userRoles',
          pipeline: [
            { $match: { status: 'active' } },
            {
              $lookup: {
                from: 'Role',
                localField: 'roleId',
                foreignField: 'id',
                as: 'roleDetail',
              },
            },
            { $unwind: { path: '$roleDetail', preserveNullAndEmptyArrays: false } },
          ],
        },
      },
      {
        $project: {
          _id: 1,
          email: 1,
          username: 1,
          password: 1,
          realName: 1,
          avatar: 1,
          mobile: 1,
          shippingAddress: 1,
          status: 1,
          createdTime: 1,
          updateTime: 1,
          role: {
            $map: {
              input: '$userRoles.roleDetail',
              as: 'role',
              in: '$$role.roleCode',
            },
          },
        },
      },
    ];
    await execDAOCommand(
      async () => {
        records = await this.userModel
          .aggregate([{ $match: { email } }, ...pipeline])
          .exec();
      },
      '',
      this.userModel,
    );
    return get(records, '0');
  }

  async findOneById (body: FindOneByIdParams): Promise<UserModel> {
    const { id } = body;

    let records;
    await execDAOCommand(
      async () => {
        records = await this.userModel
          .findOne({ _id: id })
          .exec();
      },
      '',
      this.userModel,
    );
    return records;
  }

  async upsertByEmail (body: CreateUserData): Promise<UserModel> {
    const { username, email, avatar, password, role, realName } = body;

    let records;
    await execDAOCommand(
      async () => {
        records = await this.userModel
          .findOneAndUpdate(
            { email },
            { $set: { username, avatar, password, role, realName } },
            { new: true, upsert: true },
          )
          .exec();
      },
      '',
      this.userModel,
      true,
    );
    return records;
  }

  async updatePassByEmail (body: UpdatePassByEmailParams): Promise<UpdatePassByEmailResult> {
    const { email, password } = body;

    let records;
    await execDAOCommand(
      async () => {
        records = await this.userModel
          .updateOne(
            { email },
            { $set: { password } }
          )
          .exec();
      },
      '',
      this.userModel,
      true,
    );
    return records;
  }

  async query (body: QueryTableModel): Promise<QueryResult> {
    const { page, pageSize, sortBy, sortOrder, filters = {} } = body;
    const processedFilters: Record<string, unknown> = { ...filters } as Record<string, unknown>;
    if (get(processedFilters, '_id')) {
      processedFilters['_id'] = new Types.ObjectId(processedFilters['_id'] as string);
    }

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
          .exec();
      },
      '',
      this.userModel,
    );
    let total;
    await execDAOCommand(
      async () => {
        total = await this.userModel.countDocuments().exec();
      },
      '',
      this.userModel,
    );
    return { total, page, pageSize, records, filters: processedFilters };
  }

  async deleteById (id: string): Promise<DeleteResult> {
    let records;
    await execDAOCommand(
      async () => {
        records = await this.userModel
          .deleteOne({ _id: id })
          .exec();
      },
      '',
      this.userModel,
      true,
    );
    return records;
  }

  async verifyIdentity (body: VerifyIdentityParams): Promise<void> {
    const { uid, role } = body;
    const roles = isArray(role) ? role : [role];
    if (roles.includes(RoleCode.SUPER_ADMIN) || roles.includes(RoleCode.ADMIN)) return;

    let dbData;
    await execDAOCommand(
      async () => {
        dbData = await this.userModel
          .findOne({ _id: get(body, 'id') || get(body, '_id') })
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
