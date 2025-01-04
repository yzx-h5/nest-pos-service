import { get } from 'lodash';
import { Model } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

import { DocumentModel } from '@/db/schema/file.schema';
import { InjectModel } from '@nestjs/mongoose';
import { execDAOCommand } from '@/utils/mongo-utils';
import { RegistrationError } from '@/error/common.error';
import { generatePhotoFileName, processImage } from '@/utils/common';
export class FileDAO {
  constructor(
    @InjectModel('Document') private readonly fileModel: Model<DocumentModel>,
  ) { }

  async create (body: any): Promise<DocumentModel> {
    const { originalname, mimetype, buffer, size, uid } = body;
    const session = await this.fileModel.startSession();
    const docId = uuidv4();
    const processedBuffer = await processImage(buffer, mimetype);
    let records;
    await execDAOCommand(
      async () => {
        records = await this.fileModel
          .findOneAndUpdate(
            { docId },
            {
              $set: {
                name: generatePhotoFileName(originalname),
                type: mimetype,
                size,
                data: processedBuffer,
                uid
              },
            },
            { new: true, upsert: true },
          )
          .session(session)
          .lean()
          .exec();
      },
      '',
      this.fileModel,
    );
    return records;
  }

  async getByDocId (docId: string): Promise<DocumentModel> {
    const session = await this.fileModel.startSession();

    let records;
    await execDAOCommand(
      async () => {
        records = await this.fileModel
          .findOne({ docId })
          .session(session)
          .exec();
      },
      '',
      this.fileModel,
    );
    return records;
  }

  async deleteByDocId (docId: string): Promise<any> {
    let records;
    const session = await this.fileModel.startSession();

    await execDAOCommand(
      async () => {
        records = await this.fileModel
          .findOne({ docId })
          .session(session)
          .exec();

        if (records) {
          await this.fileModel
            .deleteOne({ docId })
            .session(session)
            .exec();
        }
      },
      '',
      this.fileModel,
    );
    return records;
  }

  async verifyIdentity (body: any) {
    const { docId, uid, role } = body;
    if (role === 'admin') return;

    const session = await this.fileModel.startSession();
    let dbData;
    await execDAOCommand(
      async () => {
        dbData = await this.fileModel
          .findOne({ docId })
          .session(session)
          .exec();
      },
      '',
      this.fileModel,
    );

    const dbUid = get(dbData, 'uid', '').toString();
    if (!dbUid) {
      throw new RegistrationError('There is no such user');
    }
    if (dbUid !== uid) {
      throw new RegistrationError('No authority to manipulate other data');
    }
  }
}