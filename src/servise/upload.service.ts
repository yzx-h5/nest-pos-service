import { File } from 'multer';
import { Injectable } from '@nestjs/common';

import { RegistrationError } from '@/error/common.error';
import { FileDAO } from '@/db/service/file-dao';
import { DocIdModel } from '@/joi-validation/model';
import { OssManager } from '@/manager/oss-manager';

@Injectable()
export class UploadService extends OssManager {
  constructor(private readonly fileDAO: FileDAO) {
    super();
  }

  async create(file: File): Promise<any> {
    try {
      const result = await this.fileDAO.create(file);
      return result;
    } catch (error) {
      if (error instanceof RegistrationError) {
        throw new RegistrationError(error.message);
      }
      throw new Error(error.message);
    }
  }

  async delete(body: DocIdModel): Promise<any> {
    try {
      const { docId } = body;
      const result = await this.fileDAO.deleteByDocId(docId);
      if (result.deletedCount === 1) {
        return true;
      }
      throw new RegistrationError('No products found');
    } catch (error) {
      if (error instanceof RegistrationError) {
        throw new RegistrationError(error.message);
      }
      throw new Error(error.message);
    }
  }

  async get(body: DocIdModel): Promise<any> {
    try {
      const { docId } = body;
      const result = await this.fileDAO.getByDocId(docId);
      return result;
    } catch (error) {
      if (error instanceof RegistrationError) {
        throw new RegistrationError(error.message);
      }
      throw new Error(error.message);
    }
  }

  async ossUpload(file: File): Promise<any> {
    try {
      const formData = new FormData();
      formData.append('file', file);
      const result =  await this.uploadFileHttp('/upload', formData);
      return result;
    } catch (error) {
      if (error instanceof RegistrationError) {
        throw new RegistrationError(error.message);
      }
      throw new Error(error.message);
    }
  }
}
