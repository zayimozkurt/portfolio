import { UserService } from '@/services/user.service';
import { ChangePasswordDto } from '@/types/dto/user/change-password.dto';
import { ResponseBase } from '@/types/response/response-base';
import { setJwtCookie } from '@/utils/set-jwt-cookie.util';
import { validateDto } from '@/utils/validate-dto.util';
import { NextResponse } from 'next/server';

export async function POST(req: Request) {
    try {
        const validateDtoResponse = await validateDto(ChangePasswordDto, await req.json());

        if (!validateDtoResponse.isSuccess || !validateDtoResponse.body) {
            return NextResponse.json(validateDtoResponse, { status: validateDtoResponse.statusCode });
        }

        const { jwt, ...response } = await UserService.changePassword(validateDtoResponse.body);

        // The old token was just revoked along with every other device's; keep
        // this device signed in with one issued under the new session version.
        if (response.isSuccess && jwt) await setJwtCookie(jwt);

        return NextResponse.json(response, {
            status: response.statusCode,
            headers: response.retryAfterSeconds ? { 'Retry-After': String(response.retryAfterSeconds) } : undefined,
        });
    } catch (error) {
        console.error(error);
        const response: ResponseBase = { isSuccess: false, message: 'internal server error', statusCode: 500 };
        return NextResponse.json(response, { status: 500 });
    }
}
