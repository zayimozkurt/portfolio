import { PortfolioItemService } from '@/services/portfolio-item.service';
import { CreateVideoUploadUrlDto } from '@/types/dto/content-media/create-video-upload-url.dto';
import { ResponseBase } from '@/types/response/response-base';
import { validateDto } from '@/utils/validate-dto.util';
import { NextResponse } from 'next/server';

/** Authorises a direct browser-to-storage video upload; the file itself never passes through here. */
export async function POST(req: Request) {
    try {
        const validateDtoResponse = await validateDto(CreateVideoUploadUrlDto, await req.json());
        if (!validateDtoResponse.isSuccess || !validateDtoResponse.body)
            return NextResponse.json(validateDtoResponse, { status: validateDtoResponse.statusCode });

        const response = await PortfolioItemService.createVideoUploadUrl(validateDtoResponse.body);

        return NextResponse.json(response, { status: response.statusCode });
    } catch (error) {
        console.error(error);
        const response: ResponseBase = { isSuccess: false, message: 'internal server error', statusCode: 500 };
        return NextResponse.json(response, { status: 500 });
    }
}
