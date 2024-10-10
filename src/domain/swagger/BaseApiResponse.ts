import { ApiProperty } from '@nestjs/swagger';

export class BaseApiResponse<T> {
  @ApiProperty({
    description: 'HTTP status code of the response',
    example: 200,
  })
  statusCode: number;

  @ApiProperty({
    description: 'Response message',
    example: 'Success',
  })
  message: string;

  @ApiProperty({
    description: 'Additional data or payload',
    example: null,
    required: false,
  })
  data: T | null;
}
