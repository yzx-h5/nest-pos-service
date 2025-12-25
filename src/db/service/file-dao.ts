// @ts-nocheck
import { get, isArray } from 'lodash';
import { Model, Types } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

import { DocumentModel, DocumentState } from '@/domain/document';
import { InjectModel } from '@nestjs/mongoose';
import { execDAOCommand } from '@/utils/mongo';
import { RegistrationError } from '@/error/common.error';
import { generatePhotoFileName, processImage, buildRegexFilters } from '@/utils/common';
import { RoleCode } from '@/domain/permissions';
import { QueryTableModel } from '@/joi-validation/model';
import { FileInfo } from '@/domain/file/file-response.types';

export class FileDAO {
  constructor(
    @InjectModel('Document') private readonly fileModel: Model<DocumentModel>,
  ) { }

  async create (body: { originalname: string; mimetype: string; buffer: Buffer; size: number; uid: string | Types.ObjectId }): Promise<DocumentModel> {
    const { originalname, mimetype, buffer, size, uid } = body;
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
          .lean()
          .exec();
      },
      '',
      this.fileModel,
      true,
    );
    return records;
  }

  async getByToken (docId: string): Promise<DocumentModel> {
    let records;
    await execDAOCommand(
      async () => {
        records = await this.fileModel
          .findOne({ docId })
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
    let records;
    await execDAOCommand(
      async () => {
        records = await this.fileModel
          .findOne({ docId })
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

  async deleteByDocId (docId: string): Promise<DocumentModel | null> {
    let records;

    await execDAOCommand(
      async () => {
        records = await this.fileModel
          .findOne({ docId })
          .exec();

        if (records) {
          await this.fileModel
            .deleteOne({ docId })
            .exec();
        }
      },
      '',
      this.fileModel,
      true,
    );
    return records;
  }

  async verifyIdentity (body: { docId: string; uid: string; role?: string }): Promise<void> {
    const { docId, uid, role } = body;
    const roles = isArray(role) ? role : [role];
    if (roles.includes(RoleCode.SUPER_ADMIN) || roles.includes(RoleCode.ADMIN)) return;

    let dbData;
    await execDAOCommand(
      async () => {
        dbData = await this.fileModel
          .findOne({ docId })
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
    records: FileInfo[];
    filters: Record<string, unknown>;
  }> {
    const { page = 1, pageSize = 10, sortBy = 'createdTime', sortOrder = 'desc', filters = {}, uid } = params;
    const processedFilters: Record<string, string | Types.ObjectId> = { ...filters as Record<string, string> };
    if (get(processedFilters, '_id')) {
      processedFilters['_id'] = new Types.ObjectId(processedFilters['_id'] as string);
    }
    if (get(processedFilters, 'uid')) {
      processedFilters['uid'] = new Types.ObjectId(processedFilters['uid'] as string);
    }
    
    const validPage = Math.max(1, Math.floor(page));
    const validPageSize = Math.max(1, Math.floor(pageSize));
    const skip = (validPage - 1) * validPageSize;
    
    const filterConditions: Record<string, unknown> = buildRegexFilters(processedFilters);
    
    if (uid) {
      filterConditions.uid = uid;
    }

    let total, records;
    await execDAOCommand(
      async () => {
        [total, records] = await Promise.all([
          this.fileModel.countDocuments(filterConditions).exec(),
          this.fileModel
            .find(filterConditions)
            .select('-data') // 排除data字段
            .sort({ [sortBy]: sortOrder === 'asc' ? 1 : -1 })
            .skip(skip)
            .limit(validPageSize)
            .populate('uid', 'username email realName')
            .exec(),
        ]);
      },
      '',
      this.fileModel,
    );

    return { total, page: validPage, pageSize: validPageSize, records: records as FileInfo[], filters };
  }

  // 批量删除文件
  async batchDeleteByDocIds(docIds: string[]): Promise<{ deletedCount: number }> {
    if (!docIds || docIds.length === 0) {
      throw new RegistrationError('No docIds provided for deletion');
    }

    let result;
    await execDAOCommand(
      async () => {
        result = await this.fileModel
          .deleteMany({ docId: { $in: docIds } })
          .exec();
      },
      '',
      this.fileModel,
      true,
    );

    if (result.deletedCount === 0) {
      throw new RegistrationError('No documents were deleted');
    }
    
    return result;
  }

  // 批量验证用户权限
  async verifyBatchIdentity(docIds: string[], uid: string, role: string) {
    const roles = isArray(role) ? role : [role];
    if (roles.includes(RoleCode.SUPER_ADMIN) || roles.includes(RoleCode.ADMIN)) return;

    let dbDataList;
    await execDAOCommand(
      async () => {
        dbDataList = await this.fileModel
          .find({ docId: { $in: docIds } })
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
    let records;
    await execDAOCommand(
      async () => {
        const updateData: { state: DocumentState; updateTime: Date; reviewNote?: string } = { 
          state,
          updateTime: new Date()
        };
        
        if (reviewNote !== undefined) {
          updateData.reviewNote = reviewNote;
        }
        
        records = await this.fileModel
          .findOneAndUpdate(
            { docId },
            { $set: updateData },
            { new: true }
          )
          .exec();
      },
      '',
      this.fileModel,
      true,
    );

    if (!records) {
      throw new RegistrationError(`File not found: ${docId}`);
    }

    return records;
  }
}
