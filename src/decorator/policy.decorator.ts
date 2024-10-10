import { SetMetadata } from '@nestjs/common';

export const POLICY_KEY = 'policy';
export const Policy = (policy: string) => SetMetadata(POLICY_KEY, policy);
