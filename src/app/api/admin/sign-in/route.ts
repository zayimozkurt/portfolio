import { UserService } from '@/services/user.service';
import { UserSignInDto } from '@/types/dto/user/user-sign-in.dto';
import { UserSignInResponse } from '@/types/response/user/user-sign-in.response';
import { setJwtCookie } from '@/utils/set-jwt-cookie.util';
import { validateDto } from '@/utils/validate-dto.util';
import { NextResponse } from 'next/server';

/** Responds the way the client expects, plus the standard Retry-After header while locked. */
function toJsonResponse({ jwt: _jwt, ...response }: UserSignInResponse) {
    return NextResponse.json(response, {
        status: response.statusCode,
        headers: response.retryAfterSeconds ? { 'Retry-After': String(response.retryAfterSeconds) } : undefined,
    });
}

/** Current lockout, so the login screen can show its countdown before anyone types. */
export async function GET() {
    const response = await UserService.readSignInLockout();
    return NextResponse.json(response, { status: response.statusCode, headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(req: Request) {
    try {
        const validateDtoResponse = await validateDto(UserSignInDto, await req.json());

        if (!validateDtoResponse.isSuccess || !validateDtoResponse.body) {
            return NextResponse.json(validateDtoResponse, { status: validateDtoResponse.statusCode });
        }

        const response = await UserService.signIn(validateDtoResponse.body);

        if (response.isSuccess && response.jwt) await setJwtCookie(response.jwt);

        return toJsonResponse(response);
    } catch (error) {
        console.error(error);
        return toJsonResponse({ isSuccess: false, message: 'internal server error', statusCode: 500 });
    }
}
