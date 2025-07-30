import { get } from 'lodash';
import { Model, Types } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

import { DocumentModel, DocumentState } from '@/db/schema/file.schema';
import { InjectModel } from '@nestjs/mongoose';
import { execDAOCommand } from '@/utils/mongo-utils';
import { RegistrationError } from '@/error/common.error';
import { generatePhotoFileName, processImage, buildRegexFilters } from '@/utils/common';
import { QueryTableModel } from '@/joi-validation/model';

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

  async getByToken (docId: string): Promise<DocumentModel> {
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
    if (!records) {
      throw new RegistrationError(`File not found: ${docId}`);
    }
    return records;
  }

  async getByDocId (docId: string): Promise<DocumentModel | null> {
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
    if (!records) {
      throw new RegistrationError(`File not found: ${docId}`);
    }

    if (records.state === DocumentState.APPROVED) {
      return records;
    }
    if (records.state === DocumentState.REJECTED) {
      throw new RegistrationError(`Image rejected due to policy violation: ${docId}`);
    }
    return null;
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

  // 分页查询文件列表（不返回data字段）
  async query(params: QueryTableModel & { uid?: string }): Promise<{
    total: number;
    page: number;
    pageSize: number;
    records: any[];
    filters: object;
  }> {
    const { page = 1, pageSize = 10, sortBy = 'createdTime', sortOrder = 'desc', filters = {}, uid } = params;
    
    // 创建过滤条件副本进行处理
    const processedFilters: any = { ...filters };
    
    // 处理 ObjectId 字段
    if (get(processedFilters, '_id')) {
      processedFilters['_id'] = new Types.ObjectId(processedFilters['_id']);
    }
    if (get(processedFilters, 'uid')) {
      processedFilters['uid'] = new Types.ObjectId(processedFilters['uid']);
    }
    
    // 确保 page 和 pageSize 是有效的正整数
    const validPage = Math.max(1, Math.floor(page));
    const validPageSize = Math.max(1, Math.floor(pageSize));
    const skip = (validPage - 1) * validPageSize;
    
    // 构建过滤条件
    const filterConditions: any = buildRegexFilters(processedFilters);
    
    // 如果指定了 uid（用于用户权限控制），添加到过滤条件中
    if (uid) {
      filterConditions.uid = uid;
    }

    const session = await this.fileModel.startSession();
    
    let total, records;
    await execDAOCommand(
      async () => {
        [total, records] = await Promise.all([
          this.fileModel.countDocuments(filterConditions).session(session),
          this.fileModel
            .find(filterConditions)
            .select('-data') // 排除data字段
            .sort({ [sortBy]: sortOrder === 'asc' ? 1 : -1 })
            .skip(skip)
            .limit(validPageSize)
            .populate('uid', 'username email realName')
            .session(session)
            .exec(),
        ]);
      },
      '',
      this.fileModel,
    );

    return { total, page: validPage, pageSize: validPageSize, records, filters };
  }

  // 批量删除文件
  async batchDeleteByDocIds(docIds: string[]): Promise<any> {
    if (!docIds || docIds.length === 0) {
      throw new RegistrationError('No docIds provided for deletion');
    }

    const session = await this.fileModel.startSession();
    
    let result;
    await execDAOCommand(
      async () => {
        result = await this.fileModel
          .deleteMany({ docId: { $in: docIds } })
          .session(session)
          .exec();
      },
      '',
      this.fileModel,
    );

    if (result.deletedCount === 0) {
      throw new RegistrationError('No documents were deleted');
    }
    
    return result;
  }

  // 批量验证用户权限
  async verifyBatchIdentity(docIds: string[], uid: string, role: string) {
    if (role === 'admin') return;

    const session = await this.fileModel.startSession();
    let dbDataList;
    await execDAOCommand(
      async () => {
        dbDataList = await this.fileModel
          .find({ docId: { $in: docIds } })
          .session(session)
          .exec();
      },
      '',
      this.fileModel,
    );

    // 检查每个文件的权限
    for (const dbData of dbDataList) {
      const dbUid = get(dbData, 'uid', '').toString();
      if (!dbUid) {
        throw new RegistrationError(`File ${dbData.docId}: There is no such user`);
      }
      if (dbUid !== uid) {
        throw new RegistrationError(`File ${dbData.docId}: No authority to manipulate other data`);
      }
    }

    // 检查是否有文件不存在
    if (dbDataList.length !== docIds.length) {
      const foundDocIds = dbDataList.map(doc => doc.docId);
      const notFoundDocIds = docIds.filter(docId => !foundDocIds.includes(docId));
      throw new RegistrationError(`Files not found: ${notFoundDocIds.join(', ')}`);
    }
  }

  // 更新文件状态
  async updateFileState(docId: string, state: DocumentState, reviewNote?: string): Promise<DocumentModel> {
    const session = await this.fileModel.startSession();
    
    let records;
    await execDAOCommand(
      async () => {
        const updateData: any = { 
          state,
          updateTime: new Date()
        };
        
        // 如果有审核备注，添加到更新数据中
        if (reviewNote !== undefined) {
          updateData.reviewNote = reviewNote;
        }
        
        records = await this.fileModel
          .findOneAndUpdate(
            { docId },
            { $set: updateData },
            { new: true }
          )
          .session(session)
          .exec();
      },
      '',
      this.fileModel,
    );

    if (!records) {
      throw new RegistrationError(`File not found: ${docId}`);
    }

    return records;
  }
}