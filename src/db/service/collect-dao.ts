import { Model } from 'mongoose';
import { Injectable } from '@nestjs/common';

import { CollectModel } from '@/domain/collect';
import { InjectModel } from '@nestjs/mongoose';
import { execDAOCommand } from '@/utils/mongo';
import {
  CreateCollectRequest,
  AddUidToCollectRequest,
  UpdateCollectRequest,
  FindCollectByPidRequest,
} from '../../types/collect-dao.types';

@Injectable()
export class CollectDAO {
  constructor(
    @InjectModel('Collect') private readonly collectModel: Model<CollectModel>,
  ) {}

  async create(body: CreateCollectRequest): Promise<CollectModel> {
    const { pid } = body;

    let record;
    await execDAOCommand(
      async () => {
        record = await this.collectModel
          .findOneAndUpdate(
            { pid },
            { $setOnInsert: { pid }, $set: { updateTime: new Date() } },
            { new: true, upsert: true, setDefaultsOnInsert: true },
          )
          .exec();
      },
      '',
      this.collectModel,
    );
    return record;
  }

  async addUidByPid(body: AddUidToCollectRequest): Promise<CollectModel> {
    const { uid, pid } = body;

    let record;
    await execDAOCommand(
      async () => {
        record = await this.collectModel
          .findOneAndUpdate(
            { pid },
            { $addToSet: { uid }, $setOnInsert: { pid }, $set: { updateTime: new Date() } },
            { new: true, upsert: true, setDefaultsOnInsert: true },
          )
          .exec();
      },
      '',
      this.collectModel,
    );

    return record;
  }

  async updateCollectionByUid(body: UpdateCollectRequest): Promise<CollectModel> {
    const { pid, uid } = body;

    let record;
    await execDAOCommand(
      async () => {
        record = await this.collectModel
          .findOneAndUpdate(
            { pid },
            { $pull: { uid: { $in: [uid] } }, $set: { updateTime: new Date() } },
            { new: true },
          )
          .exec();
      },
      '',
      this.collectModel,
    );
    return record;
  }

  async deleteByPid(pid: string): Promise<CollectModel> {
    let record;

    await execDAOCommand(
      async () => {
        record = await this.collectModel.deleteOne({ pid }).exec();
      },
      '',
      this.collectModel,
    );
    return record;
  }

  async findOneByPid(body: FindCollectByPidRequest): Promise<CollectModel> {
    const { pid } = body;

    let record;
    await execDAOCommand(
      async () => {
        record = await this.collectModel.findOne({ pid }).exec();
      },
      '',
      this.collectModel,
    );
    return record;
  }
}
