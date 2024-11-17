import { get } from 'lodash';
import { File } from 'multer';
import { Injectable } from '@nestjs/common';

import { ApolloConfigService } from '@/servise/apollo.service';
import { RegistrationError } from '@/error/common.error';
import { FileDAO } from '@/db/service/file-dao';
import { DocIdModel } from '@/joi-validation/model';
import { OssManager } from '@/manager/oss-manager';

@Injectable()
export class UploadService extends OssManager {
  constructor(
    private readonly configService: ApolloConfigService,
    private readonly fileDAO: FileDAO
  ) {
    super(configService);
  }

  async create(file: File, request: Request): Promise<any> {
    try {
      const { _id: uid } = get(request, 'user');
      const result = await this.fileDAO.create({...file, uid});
      return result;
    } catch (error) {
      if (error instanceof RegistrationError) {
        throw new RegistrationError(error.message);
      }
      throw new Error(error.message);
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
      if (error instanceof RegistrationError) {
        throw new RegistrationError(error.message);
      }
      throw new Error(error.message);
    }
  }

  async get(body: DocIdModel, request: Request): Promise<any> {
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
