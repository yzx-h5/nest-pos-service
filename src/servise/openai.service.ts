import { Injectable } from '@nestjs/common';

import { ApolloConfigService } from '@/servise/apollo.service';
import { RegistrationError } from '@/error/common.error';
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
      const result =  await this.completions('/completions', body);
      return result;
    } catch (error) {
      if (error instanceof RegistrationError) {
        throw new RegistrationError(error.message);
      }
      throw new Error(error.message);
    }
  }
}
