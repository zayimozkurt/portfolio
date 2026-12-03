import { ResponseBase } from '@/types/response/response-base';

export interface CreateVideoUploadUrlResponse extends ResponseBase {
    /** One-time URL the browser PUTs the file to. */
    uploadUrl?: string;
    /** Where the video will be publicly served once the upload finishes. */
    url?: string;
}
