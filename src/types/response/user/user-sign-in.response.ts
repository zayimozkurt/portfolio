import { ResponseBase } from '@/types/response/response-base';

export interface UserSignInResponse extends ResponseBase {
    jwt?: string;
    /** Set while sign-in is locked: whole seconds until the next attempt is allowed. */
    retryAfterSeconds?: number;
}
