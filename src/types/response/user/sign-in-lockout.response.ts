import { ResponseBase } from '@/types/response/response-base';

export interface SignInLockoutResponse extends ResponseBase {
    /** 0 when sign-in is not locked. */
    retryAfterSeconds?: number;
}
