import { TestimonialService } from '@/services/testimonial.service';
import { ReorderTestimonialsDto } from '@/types/dto/testimonial/reorder-testimonials.dto';
import { ResponseBase } from '@/types/response/response-base';
import { validateDto } from '@/utils/validate-dto.util';
import { NextResponse } from 'next/server';

export async function PATCH(req: Request) {
    try {
        const validateDtoResponse = await validateDto(ReorderTestimonialsDto, await req.json());
        if (!validateDtoResponse.isSuccess || !validateDtoResponse.body)
            return NextResponse.json(validateDtoResponse, { status: validateDtoResponse.statusCode });

        const response = await TestimonialService.reorder(validateDtoResponse.body);
        return NextResponse.json(response, { status: response.statusCode });
    } catch (error) {
        console.error(error);
        const response: ResponseBase = { isSuccess: false, message: 'internal server error', statusCode: 500 };
        return NextResponse.json(response, { status: 500 });
    }
}
