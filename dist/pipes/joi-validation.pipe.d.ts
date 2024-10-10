import { ArgumentMetadata, PipeTransform } from '@nestjs/common';
export declare class JoiValidationPipe implements PipeTransform {
    transform(value: string, metadata: ArgumentMetadata): any;
}
