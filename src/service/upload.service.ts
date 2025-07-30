import { get } from 'lodash';
import { File } from 'multer';
import { Injectable } from '@nestjs/common';

import { ApolloConfigService } from '@/service/apollo.service';
import { RegistrationError } from '@/error/common.error';
import { FileDAO } from '@/db/service/file-dao';
import { DocIdModel, BatchDeleteFileModel, QueryTableModel } from '@/joi-validation/model';
import { OssManager } from '@/manager/oss-manager';
import { AutoReviewProcessorService } from '@/service/auto-review-processor.service';
import { FileReviewData } from '@/utils/file-review.utils';

@Injectable()
export class UploadService extends OssManager {
  constructor(
    private readonly configService: ApolloConfigService,
    private readonly fileDAO: FileDAO,
    private readonly autoReviewProcessor: AutoReviewProcessorService
  ) {
    super(configService);
  }

  async create(file: File, request: Request): Promise<any> {
    try {
      const { _id: uid } = get(request, 'user');
      const result = await this.fileDAO.create({...file, uid});
      
      // 文件创建成功后，添加到AI审核队列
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
          // 队列添加失败不影响文件创建成功的返回
        }
      }
      
      return result;
    } catch (error) {
      return error;
    }
  }

  async delete(body: DocIdModel, request: Request): Promise<any> {
    try {
      const { _id: uid, role } = get(request, 'user');
      await this.fileDAO.verifyIdentity({...body, uid, role});

      const { docId } = body;
      const result = await this.fileDAO.deleteByDocId(docId);
      if (get(result, 'deletedCount') === 1) {
        return true;
      }
    } catch (error) {
      return error;
    }
  }

  async getByToken(body: DocIdModel, request: Request): Promise<any> {
    try {
      const { docId } = body;
      const result = await this.fileDAO.getByToken(docId);
      return result;
    } catch (error) {
      return error;
    }
  }

  async get(body: DocIdModel, request: Request): Promise<any> {
    try {
      const { docId } = body;
      const result = await this.fileDAO.getByDocId(docId);
      return result;
    } catch (error) {
      return error;
    }
  }

  async ossUpload(file: File): Promise<any> {
    try {
      const formData = new FormData();
      formData.append('file', file);
      const result =  await this.uploadFileHttp('/upload', formData);
      return result;
    } catch (error) {
      return error;
    }
  }

  // 分页查询文件列表
  async queryFiles(body: QueryTableModel, request: Request): Promise<any> {
    try {
      const { _id: uid, role } = get(request, 'user');
      
      // 管理员可以查看所有文件，普通用户只能查看自己的
      const queryParams = role === 'admin' ? body : { ...body, uid };
      
      const result = await this.fileDAO.query(queryParams);
      return result;
    } catch (error) {
      return error;
    }
  }

  // 批量删除文件
  async batchDelete(body: BatchDeleteFileModel, request: Request): Promise<any> {
    try {
      const { _id: uid, role } = get(request, 'user');
      const { docIds } = body;

      // 验证每个文件的权限
      await this.fileDAO.verifyBatchIdentity(docIds, uid, role);

      const result = await this.fileDAO.batchDeleteByDocIds(docIds);
      return { 
        deletedCount: result.deletedCount
      };
    } catch (error) {
      return error;
    }
  }
}
