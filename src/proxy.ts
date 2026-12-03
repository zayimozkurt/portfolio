import { UserService } from '@/services/user.service';
import { NextRequest, NextResponse } from 'next/server';

// Runs on the Node.js runtime (the Next 16 default for proxy), so it can reach
// the database to check the token's session version.
export async function proxy(request: NextRequest) {
    const jwt = request.cookies.get('jwt')?.value;

    const authorizationResponse = await UserService.authorize(jwt);

    if (!authorizationResponse.isSuccess) {
        return NextResponse.json(authorizationResponse, { status: authorizationResponse.statusCode });
    }

    return NextResponse.next();
}

export const config = {
    matcher: ['/api/admin/:path((?!sign-in|sign-out).*)'],
};
