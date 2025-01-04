import { ClientSession, Model } from 'mongoose';

import { CollectModel } from '@/db/schema/collect.schema';
import { InjectModel } from '@nestjs/mongoose';
import { execDAOCommand } from '@/utils/mongo-utils';
export class CollectDAO {
  constructor(
    @InjectModel('Collect') private readonly collectModel: Model<CollectModel>,
  ) {}

  async create(body: any): Promise<CollectModel> {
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

  async addUidByPid(body: any): Promise<CollectModel> {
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
  
  async updateCollectionByUid(body: any): Promise<CollectModel> {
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

  async findOneByPid(body: any): Promise<CollectModel> {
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
