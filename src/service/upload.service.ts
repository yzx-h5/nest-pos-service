import { get } from 'lodash';
import { File } from 'multer';
import { Response, Request } from 'express';
import { Injectable } from '@nestjs/common';

import { ApolloConfigService } from '@/service/apollo.service';
import { FileDAO } from '@/db/service/file-dao';
import { DocIdModel, BatchDeleteFileModel, QueryTableModel } from '@/joi-validation/model';
import { OssManager } from '@/manager/oss-manager';
import { AutoReviewProcessorService } from '@/service/auto-review.service';
import { FileReviewData } from '@/domain/file-review';
import {
  CreateFileResponse,
  DeleteFileResponse,
  GetFileByTokenResponse,
  GetFileResponse,
  OssUploadResponse,
  QueryFilesResponse,
  BatchDeleteFileResponse,
} from '@/domain/file';

@Injectable()
export class UploadService extends OssManager {
  constructor(
    private readonly configService: ApolloConfigService,
    private readonly fileDAO: FileDAO,
    private readonly autoReviewProcessor: AutoReviewProcessorService
  ) {
    super({
      getApolloConfig: async () => Promise.resolve({
        ossServicePath: configService.getApolloConfig().ossServicePath,
        ossAuthToken: configService.getApolloConfig().ossAuthToken,
      }),
    });
  }

  async create(file: File, request: Request): Promise<CreateFileResponse> {
    try {
      const { _id: uid } = get(request, 'user');
      const result = await this.fileDAO.create({...file, uid});
      if (result && result.docId) {
        const fileReviewData: FileReviewData = {
          docId: result.docId,
          uid: uid.toString(),
          fileName: result.name
        };
        
        try {
          await this.autoReviewProcessor.addFileReviewJob(fileReviewData);
          console.log(`文件 ${result.docId} 已添加到审核队列`);
        } catch (queueError) {
          console.error(`添加文件到审核队列失败: ${result.docId}`, queueError);
        }
      }
      
      return result;
    } catch (error) {
      return error as CreateFileResponse;
    }
  }

  async delete(body: DocIdModel, request: Request): Promise<DeleteFileResponse> {
    try {
      const { _id: uid, role } = get(request, 'user');
      await this.fileDAO.verifyIdentity({...body, uid, role});

      const { docId } = body;
      const result = await this.fileDAO.deleteByDocId(docId);
      if (get(result, 'deletedCount') === 1) {
        return { success: true };
      }
      return { success: false };
    } catch (error) {
      return error as DeleteFileResponse;
    }
  }

  async getByToken(res: Response, request: Request): Promise<GetFileByTokenResponse> {
    try {
      const docId = get(request, 'query.docId');
      const result = await this.fileDAO.getByToken(docId);
      return result;
    } catch (error) {
      return error as GetFileByTokenResponse;
    }
  }

  async get(res: Response, request: Request): Promise<GetFileResponse> {
    try {
      const docId = get(request, 'query.docId');
      const result = await this.fileDAO.getByDocId(docId);
      return result;
    } catch (error) {
      return error as GetFileResponse;
    }
  }

  async ossUpload(file: File): Promise<OssUploadResponse> {
    try {
      const formData = new FormData();
      formData.append('file', file);
      const result = await this.uploadFileHttp<OssUploadResponse>('/upload', formData);
      return result;
    } catch (error) {
      return error as OssUploadResponse;
    }
  }

  // 分页查询文件列表
  async queryFiles(body: QueryTableModel, request: Request): Promise<QueryFilesResponse> {
    try {
      const result = await this.fileDAO.query(body);
      return {
        ...result,
        filters: result.filters as Record<string, unknown>
      };
    } catch (error) {
      return error as QueryFilesResponse;
    }
  }

  // 批量删除文件
  async batchDelete(body: BatchDeleteFileModel, request: Request): Promise<BatchDeleteFileResponse> {
    try {
      const { _id: uid, role } = get(request, 'user');
      const { docIds } = body;
      await this.fileDAO.verifyBatchIdentity(docIds, uid, role);
      const result = await this.fileDAO.batchDeleteByDocIds(docIds);
      return { 
        deletedCount: result.deletedCount
      };
    } catch (error) {
      return error as BatchDeleteFileResponse;
    }
  }
}
