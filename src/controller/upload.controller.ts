import { from, Observable } from 'rxjs';
import { Response, Request } from 'express';
import { File } from 'multer';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Post,
  Query,
  Res,
  Req,
  UploadedFile,
  UseInterceptors,
  UsePipes,
  UseGuards,
} from '@nestjs/common';
import { LoggingInterceptor } from '@/interceptors/logging.interceptor';
import { ApiOperation, ApiTags, ApiHeader, ApiConsumes, ApiBody, ApiCreatedResponse } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';

import { Action } from '@/domain';
import { UploadService } from '@/service/upload.service';
import { JoiValidationPipe } from '@/joi-validation/joi-validation';
import { throwControllerExceptions } from '@/utils/common';
import { UploadModel, DocIdModel, BatchDeleteFileModel, QueryTableModel } from '@/joi-validation/model';
import { JwtAuthGuard } from '@/guard/jwt-auth.guard';
import { TokenAuthGuard } from '@/guard/token-auth.guard';
import { CheckPolicies, PoliciesGuard } from '@/guard/policies.guard';
import { ArticlePolicyHandler } from '@/casl/article.policy.handler';
import { BaseApiResponse } from '@/domain/swagger/BaseApiResponse';
import { Policy } from '@/decorator/policy.decorator';
import { IFmtResponse } from '@/domain/response/response.types';
import {
  CreateFileResponse,
  DeleteFileResponse,
  GetFileResponse,
  GetFileByTokenResponse,
  OssUploadResponse,
  QueryFilesResponse,
  BatchDeleteFileResponse,
} from '@/domain/file';

@ApiTags('操作文件集合')
@ApiHeader({
  name: 'Authorization-Swagger',
  description: 'Access token',
  required: true,
})
@Controller('file')
export class UploadController {
  constructor(private readonly uploadService: UploadService) { }

  @Post('uploadDocument')
  @ApiOperation({ summary: '上传文件' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @ApiConsumes('multipart/form-data')
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.FILE_UPLOADDOCUMENT))
  @UseInterceptors(LoggingInterceptor)
  @UseInterceptors(FileInterceptor('file'))
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(UploadModel.schema))
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  upload(@UploadedFile() file: File, @Req() request: Request): Observable<IFmtResponse<CreateFileResponse>> {
    const observable = from(this.uploadService.create(file, request));
    return throwControllerExceptions(observable);
  }

  @Get('get')
  @ApiOperation({ summary: '获取文件' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.FILE_GET))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(DocIdModel.schema))
  get(@Res() res: Response, @Req() request: Request): Observable<IFmtResponse<GetFileResponse>> {
    const observable = from(this.uploadService.get(res, request));
    return throwControllerExceptions(observable, res, 'inline');
  }

  @Get('download')
  @ApiOperation({ summary: '下载文件' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.FILE_GET))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(DocIdModel.schema))
  download(@Res() res: Response, @Req() request: Request): Observable<IFmtResponse<GetFileResponse>> {
    const observable = from(this.uploadService.get(res, request));
    return throwControllerExceptions(observable, res, 'attachment');
  }

  @Get('getByToken')
  @ApiOperation({ summary: '通过Token获取文件' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @Policy('1q2w3e4r5t6y7u8i9o0p1')
  @UseGuards(TokenAuthGuard)
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(DocIdModel.schema))
  getByToken(@Res() res: Response, @Req() request: Request): Observable<IFmtResponse<GetFileByTokenResponse>> {
    const observable = from(this.uploadService.getByToken(res, request));
    return throwControllerExceptions(observable, res, 'inline');
  }

  @Delete('delete')
  @ApiOperation({ summary: '删除文件' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.FILE_DELETE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(DocIdModel.schema))
  delete(@Body() body: DocIdModel, @Req() request: Request): Observable<IFmtResponse<DeleteFileResponse>> {
    const observable = from(this.uploadService.delete(body, request));
    return throwControllerExceptions(observable);
  }

  @Post('ossUpload')
  @ApiOperation({ summary: 'oss大文件上传' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @ApiConsumes('multipart/form-data')
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.FILE_UPLOADDOCUMENT))
  @UseInterceptors(LoggingInterceptor)
  @UseInterceptors(FileInterceptor('file'))
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(UploadModel.schema))
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  ossUpload(@UploadedFile() file: File): Observable<IFmtResponse<OssUploadResponse>> {
    const observable = from(this.uploadService.ossUpload(file));
    return throwControllerExceptions(observable);
  }

  @Post('query')
  @ApiOperation({ summary: '分页查询文件列表' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.FILE_GET))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(QueryTableModel.schema))
  queryFiles(@Body() body: QueryTableModel, @Req() request: Request): Observable<IFmtResponse<QueryFilesResponse>> {
    const observable = from(this.uploadService.queryFiles(body, request));
    return throwControllerExceptions(observable);
  }

  @Delete('batchDelete')
  @ApiOperation({ summary: '批量删除文件' })
  @ApiCreatedResponse({ type: BaseApiResponse })
  @UseGuards(JwtAuthGuard)
  @UseGuards(PoliciesGuard)
  @CheckPolicies(new ArticlePolicyHandler(Action.FILE_DELETE))
  @UseInterceptors(LoggingInterceptor)
  @HttpCode(200)
  @UsePipes(new JoiValidationPipe(BatchDeleteFileModel.schema))
  batchDeleteFiles(@Body() body: BatchDeleteFileModel, @Req() request: Request): Observable<IFmtResponse<BatchDeleteFileResponse>> {
    const observable = from(this.uploadService.batchDelete(body, request));
    return throwControllerExceptions(observable);
  }
}
