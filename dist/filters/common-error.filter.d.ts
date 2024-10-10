import { ExceptionFilter, ArgumentsHost } from '@nestjs/common';
import { CommonError } from '@/error/common.error';
export declare class CommonErrorFilter implements ExceptionFilter {
    catch(error: CommonError, host: ArgumentsHost): void;
}
