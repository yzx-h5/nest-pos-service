import { ClientSession, Model } from 'mongoose';

import { CollectModel } from '@/domain/collect';
import { InjectModel } from '@nestjs/mongoose';
import { execDAOCommand } from '@/utils/mongo-utils';

/**
 * 创建收藏请求接口
 */
export interface CreateCollectRequest {
  pid: string;
}

/**
 * 添加用户ID到收藏请求接口
 */
export interface AddUidToCollectRequest {
  uid: string;
  pid: string;
}

/**
 * 更新收藏请求接口
 */
export interface UpdateCollectRequest {
  pid: string;
  uid: string;
}

/**
 * 根据PID查询收藏请求接口
 */
export interface FindCollectByPidRequest {
  pid: string;
}

export class CollectDAO {
  constructor(
    @InjectModel('Collect') private readonly collectModel: Model<CollectModel>,
  ) {}

  async create(body: CreateCollectRequest): Promise<CollectModel> {
    const { pid} = body;
    const session = await this.collectModel.startSession();

    let record;
    await execDAOCommand(
      async () => {
        record = new this.collectModel({
          pid
        });
        await record.save({ session });
      },
      '',
      this.collectModel,
    );
    return record;
  }

  async addUidByPid(body: AddUidToCollectRequest): Promise<CollectModel> {
    const { uid, pid } = body;
    const session = await this.collectModel.startSession();
  
    let record;
    await execDAOCommand(
      async () => {
        record = await this.collectModel.findOne({ pid }).session(session).exec();
        if (!record) {
          record = await this.collectModel.create([{  pid }], { session });
        }
        record = await this.collectModel
          .findOneAndUpdate(
            {  pid },
            { $addToSet: { uid: { $each: [uid] } } },
            { new: true, session },
          )
          .session(session)
          .exec();
      },
      '',
      this.collectModel,
    );
  
    return record;
  }
  
  async updateCollectionByUid(body: UpdateCollectRequest): Promise<CollectModel> {
    const { pid, uid } = body;
    const session = await this.collectModel.startSession();

    let record;
    await execDAOCommand(
      async () => {
        record = await this.collectModel
          .findOneAndUpdate(
            { pid },
            { $pull: { uid: { $in: [uid] } } },
            { new: true, session },
          )
          .session(session)
          .exec();
      },
      '',
      this.collectModel,
    );
    return record;
  }

  async deleteByPid(pid: string): Promise<CollectModel> {
    let record;
    const session = await this.collectModel.startSession();

    await execDAOCommand(
      async () => {
        record = await this.collectModel
          .deleteOne({ pid })
          .session(session)
          .exec();
      },
      '',
      this.collectModel,
    );
    return record;
  }

  async findOneByPid(body: FindCollectByPidRequest): Promise<CollectModel> {
    const { pid } = body;
    const session = await this.collectModel.startSession();

    let record;
    await execDAOCommand(
      async () => {
        record = await this.collectModel
          .findOne({ pid})
          .session(session)
          .exec();
      },
      '',
      this.collectModel,
    );
    return record;
  }
}
