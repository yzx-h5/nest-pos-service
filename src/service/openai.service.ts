import { Injectable } from '@nestjs/common';

import { ApolloConfigService } from '@/service/apollo.service';
import { AiManager } from '@/manager/ai-manager';

@Injectable()
export class OpenaiService  extends AiManager  {

  constructor(
    private readonly configService: ApolloConfigService
  ) {
    super(configService);
  }
  async completions(body: any, request: Request): Promise<any> {
    try {
      const result =  await super.completions('/completions', body);
      return result;
    } catch (error) {
      return error;
    }
  }
}
