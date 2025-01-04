import { from, Observable} from 'rxjs';
import { Response } from 'express';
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
import { UploadService } from '@/servise/upload.service';
import { JoiValidationPipe } from '@/joi-validation/joi-validation';
import { throwControllerExceptions } from '@/utils/common';
import { UploadModel, DocIdModel } from '@/joi-validation/model';
import { JwtAuthGuard } from '@/guard/jwt-auth.guard';
import { CheckPolicies, PoliciesGuard } from '@/guard/policies.guard';
import { ArticlePolicyHandler } from '@/casl/article.policy.handler';
import { BaseApiResponse } from '@/domain/swagger/BaseApiResponse';

@ApiTags('操作文件集合')
@ApiHeader({
  name: 'Authorization-Swagger',
  description: 'Access token',
  required: true,
})
@Controller('file')
export class UploadController {
  constructor(private readonly uploadService: UploadService) {}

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
 upload(@UploadedFile() file: File, @Req() request: Request): Promise<Observable<any>> {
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
  get(@Query('docId') body: DocIdModel, @Res() res: Response, @Req() request: Request): Promise<Observable<any>> {
    const observable = from(this.uploadService.get(body, request));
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
  download(@Query('docId') body: DocIdModel, @Res() res: Response, @Req() request: Request): Promise<Observable<any>> {
    const observable = from(this.uploadService.get(body, request));
    return throwControllerExceptions(observable, res, 'attachment');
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
  delete(@Body() body: DocIdModel, @Req() request: Request): Promise<Observable<any>> {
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
 ossUpload(@UploadedFile() file: File): Promise<Observable<any>> {
    const observable = from(this.uploadService.ossUpload(file));
    return throwControllerExceptions(observable);
  }
}
