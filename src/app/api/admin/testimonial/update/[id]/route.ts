import { TestimonialService } from '@/services/testimonial.service';
import { UpdateTestimonialDto } from '@/types/dto/testimonial/update-testimonial.dto';
import { ResponseBase } from '@/types/response/response-base';
import { validateDto } from '@/utils/validate-dto.util';
import { NextRequest, NextResponse } from 'next/server';

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await context.params;

        const validateDtoResponse = await validateDto(UpdateTestimonialDto, await req.json());
        if (!validateDtoResponse.isSuccess || !validateDtoResponse.body)
            return NextResponse.json(validateDtoResponse, { status: validateDtoResponse.statusCode });

        const response = await TestimonialService.updateById(id, validateDtoResponse.body);
        return NextResponse.json(response, { status: response.statusCode });
    } catch (error) {
        console.error(error);
        const response: ResponseBase = { isSuccess: false, message: 'internal server error', statusCode: 500 };
        return NextResponse.json(response, { status: 500 });
    }
}
