import { ResponseBase } from '@/types/response/response-base';

export interface CreateTestimonialResponse extends ResponseBase {
    /** Lets the client follow up with a photo upload for the new testimonial. */
    id?: string;
}
