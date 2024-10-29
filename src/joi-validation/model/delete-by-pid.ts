import * as Joi from 'joi';
import { ApiProperty } from '@nestjs/swagger';
export class DeleteByPidModel {
  @ApiProperty({
    description: '产品id',
    example: '001',
  })
  pid: string;
  static schema = Joi.object({
    pid: Joi.string().required(),
  });

  static validate(data: string): string {
    const { error, value } = this.schema.validate(data);
    if (error) {
      throw new Error(`Validation failed: ${error.message}`);
    }
    return value;
  }
}
