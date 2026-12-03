import { jwtCookieSettings } from '@/constants/cookie-settings.constant';
import { ResponseCookie } from 'next/dist/compiled/@edge-runtime/cookies';
import { cookies } from 'next/headers';

export async function setJwtCookie(jwt: string): Promise<void> {
    const cookieOptions: Partial<ResponseCookie> = {
        maxAge: jwtCookieSettings.expiresIn,
        secure: jwtCookieSettings.isSecure,
        httpOnly: jwtCookieSettings.isHttpOnly,
        sameSite: jwtCookieSettings.sameSite,
    };

    (await cookies()).set('jwt', jwt, cookieOptions);
}
