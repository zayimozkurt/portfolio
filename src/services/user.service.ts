import { renderResumePdf } from '@/components/resume-pdf/render-resume-pdf';
import { jwtCookieSettings } from '@/constants/cookie-settings.constant';
import { getRemainingLockoutSeconds, getSignInLockoutMinutes } from '@/constants/sign-in-lockout.constant';
import { SupabaseBucketName } from '@/enums/supabase-bucket-name.enum';
import { DecodedJwtPayload } from '@/types/decoded-jwt-payload.interface';
import { ChangePasswordDto } from '@/types/dto/user/change-password.dto';
import { UpdateUserDto } from '@/types/dto/user/update-user.dto';
import { UserSignInDto } from '@/types/dto/user/user-sign-in.dto';
import { UserSignUpDto } from '@/types/dto/user/user-sign-up.dto';
import { ResponseBase } from '@/types/response/response-base';
import { ReadUserByIdResponse } from '@/types/response/user/read-user-by-id.response';
import { SignInLockoutResponse } from '@/types/response/user/sign-in-lockout.response';
import { UserSignInResponse } from '@/types/response/user/user-sign-in.response';
import { getUserId } from '@/utils/get-user-id.util';
import { supabase } from '@/utils/supabase-client';
import bcrypt from 'bcrypt';
import jsonwebtoken, { JsonWebTokenError } from 'jsonwebtoken';
import { prisma } from 'prisma/prisma-client';

export class UserService {
    private constructor() {}

    static async signUp(userSignInDto: UserSignUpDto): Promise<ResponseBase> {
        try {
            const { password, ...restOfDto } = userSignInDto;
            const passwordHash = bcrypt.hashSync(password, 10);
            await prisma.user.create({
                data: {
                    ...restOfDto,
                    passwordHash,
                },
            });
            return { isSuccess: true, message: 'success', statusCode: 201 };
        } catch (error) {
            console.error(error);
            return { isSuccess: false, message: "internal server error", statusCode: 500 };
        }
    }

    static async signIn(userSignInDto: UserSignInDto): Promise<UserSignInResponse> {
        try {
            // Single-tenant: the password alone identifies the one account, so
            // there is no username to look up.
            const user = await prisma.user.findFirst();
            if (!user) return { isSuccess: false, message: 'no user found', statusCode: 404 };

            const rejection = await this.checkPasswordWithLockout(user, userSignInDto.password);
            if (rejection) return rejection;

            const jwt = this.issueJwt(user.id, user.sessionVersion);
            if (!jwt) return { isSuccess: false, message: 'secret is undefined', statusCode: 500 };

            return { isSuccess: true, message: 'signed in', jwt, statusCode: 200 };
        } catch (error) {
            console.error(error);
            return { isSuccess: false, message: "internal server error", statusCode: 500 };
        }
    }

    /**
     * How long sign-in is still blocked, so the login screen can show the
     * countdown straight away. It reveals nothing a single failed attempt
     * would not — the failure count itself never leaves the server.
     */
    static async readSignInLockout(): Promise<SignInLockoutResponse> {
        try {
            const user = await prisma.user.findFirst({ select: { lockedUntil: true } });

            return {
                isSuccess: true,
                message: 'lockout read',
                retryAfterSeconds: getRemainingLockoutSeconds(user?.lockedUntil ?? null),
                statusCode: 200,
            };
        } catch (error) {
            console.error(error);
            return { isSuccess: false, message: "internal server error", statusCode: 500 };
        }
    }

    /**
     * Requires the current password — and wrong guesses at it count toward the
     * same lockout as sign-in, so a stolen session cannot be used to brute-force
     * it. Bumping `sessionVersion` signs out every other device; the caller gets
     * a fresh token so the current one stays signed in.
     */
    static async changePassword(dto: ChangePasswordDto): Promise<UserSignInResponse> {
        try {
            const user = await prisma.user.findFirst();
            if (!user) return { isSuccess: false, message: 'no user found', statusCode: 404 };

            const rejection = await this.checkPasswordWithLockout(user, dto.currentPassword);
            if (rejection) return rejection;

            if (await bcrypt.compare(dto.newPassword, user.passwordHash)) {
                return { isSuccess: false, message: 'New password must differ from the current one.', statusCode: 400 };
            }

            const updatedUser = await prisma.user.update({
                where: { id: user.id },
                data: {
                    passwordHash: await bcrypt.hash(dto.newPassword, 10),
                    sessionVersion: { increment: 1 },
                },
                select: { id: true, sessionVersion: true },
            });

            const jwt = this.issueJwt(updatedUser.id, updatedUser.sessionVersion);
            if (!jwt) return { isSuccess: false, message: 'secret is undefined', statusCode: 500 };

            return { isSuccess: true, message: 'Password changed. Other devices have been signed out.', jwt, statusCode: 200 };
        } catch (error) {
            console.error(error);
            return { isSuccess: false, message: "internal server error", statusCode: 500 };
        }
    }

    /**
     * Valid signature *and* issued under the current session version. The
     * version check costs one tiny query, but it is what lets a password change
     * revoke tokens already handed out. Tokens from before versioning existed
     * carry none and count as version 0.
     */
    static async authorize(jwt: string | undefined): Promise<ResponseBase> {
        if (!jwt)
            return {
                isSuccess: false,
                message: 'Authorization failed.',
                statusCode: 401,
            };

        try {
            const decoded = jsonwebtoken.verify(jwt, jwtCookieSettings.secret!) as DecodedJwtPayload;

            if (!decoded.userId)
                return {
                    isSuccess: false,
                    message: 'token is missing a userId',
                    statusCode: 403,
                };

            const user = await prisma.user.findUnique({ where: { id: decoded.userId }, select: { sessionVersion: true } });

            if (!user || user.sessionVersion !== (decoded.sessionVersion ?? 0))
                return { isSuccess: false, message: 'Session expired. Please sign in again.', statusCode: 401 };

            return { isSuccess: true, message: 'authorized', statusCode: 200 };
        } catch (error) {
            if (error instanceof JsonWebTokenError) {
                return {
                    isSuccess: false,
                    message: error.message,
                    statusCode: 401
                };
            }

            console.error(error);
            return { isSuccess: false, message: "internal server error", statusCode: 500 };
        }
    }

    /**
     * Checks a password against the escalating lockout. Returns the rejection to
     * send back, or null when the password is right (which also clears the
     * failure count).
     */
    private static async checkPasswordWithLockout(
        user: { id: string; passwordHash: string; failedSignInAttempts: number; lockedUntil: Date | null },
        password: string
    ): Promise<UserSignInResponse | null> {
        const lockedForSeconds = getRemainingLockoutSeconds(user.lockedUntil);

        if (lockedForSeconds > 0) {
            return {
                isSuccess: false,
                message: 'Too many failed attempts.',
                retryAfterSeconds: lockedForSeconds,
                statusCode: 429,
            };
        }

        const isMatch = await bcrypt.compare(password, user.passwordHash);

        if (!isMatch) {
            // The count deliberately survives an expired lockout — resetting it
            // there would hand an attacker a fresh batch of free guesses every
            // time one elapsed. Only a correct password clears it.
            const failedSignInAttempts = user.failedSignInAttempts + 1;
            const lockoutMinutes = getSignInLockoutMinutes(failedSignInAttempts);

            await prisma.user.update({
                where: { id: user.id },
                data: {
                    failedSignInAttempts,
                    lockedUntil: lockoutMinutes > 0 ? new Date(Date.now() + lockoutMinutes * 60_000) : null,
                },
            });

            if (lockoutMinutes > 0) {
                return {
                    isSuccess: false,
                    message: 'Wrong password. Too many failed attempts.',
                    retryAfterSeconds: lockoutMinutes * 60,
                    statusCode: 429,
                };
            }

            return { isSuccess: false, message: 'Wrong password.', statusCode: 401 };
        }

        if (user.failedSignInAttempts !== 0 || user.lockedUntil !== null) {
            await prisma.user.update({
                where: { id: user.id },
                data: { failedSignInAttempts: 0, lockedUntil: null },
            });
        }

        return null;
    }

    private static issueJwt(userId: string, sessionVersion: number): string | null {
        const { secret, expiresIn } = jwtCookieSettings;
        if (!secret || !expiresIn) return null;

        return jsonwebtoken.sign({ userId, sessionVersion }, secret, { expiresIn });
    }

    static async readById(): Promise<ReadUserByIdResponse> {
        try {
            // findFirst rather than getUserId() + findUnique: there is only one user,
            // so looking the id up first would cost an extra round trip (and an extra
            // pooled connection) on every cold start to learn something the query
            // does not need.
            const user = await prisma.user.findFirst({
                // Without this every include below becomes its own round trip to the
                // database (11 in total, ~1.9s). 'join' collapses them into one query.
                relationLoadStrategy: 'join',
                // Never leave the server: the hash, and the sign-in throttling
                // state that would tell an attacker how close a lockout is.
                omit: { passwordHash: true, failedSignInAttempts: true, lockedUntil: true, sessionVersion: true },
                include: {
                    skills: { orderBy: { order: 'asc' } },
                    userImages: true,
                    contacts: { orderBy: { order: 'asc' } },
                    experiences: {
                        orderBy: {
                            startDate: 'desc',
                        },
                        include: { skills: { orderBy: { order: 'asc' } } },
                    },
                    educations: {
                        orderBy: {
                            startDate: 'desc',
                        },
                        include: { skills: { orderBy: { order: 'asc' } } },
                    },
                    portfolioItems: { orderBy: { order: 'asc' }, include: { skills: { orderBy: { order: 'asc' } } } },
                    testimonials: { orderBy: { order: 'asc' } },
                },
            });

            if (!user) {
                return { isSuccess: false, message: 'no user found', statusCode: 404 };
            }

            return {
                isSuccess: true,
                message: 'user read',
                user,
                statusCode: 200,
            };
        } catch (error) {
            console.error(error);
            return { isSuccess: false, message: "internal server error", statusCode: 500 };
        }
    }

    // Passwords are deliberately not updatable here — see changePassword().
    static async update(updateUserDto: UpdateUserDto): Promise<ResponseBase> {
        try {
            const userId = await getUserId();

            await prisma.user.update({
                where: {
                    id: userId,
                },
                data: updateUserDto,
            });
            return { isSuccess: true, message: 'user updated', statusCode: 200 };
        } catch (error) {
            console.error(error);
            return { isSuccess: false, message: "internal server error", statusCode: 500 };
        }
    }

    static async upsertCv(file: File): Promise<ResponseBase> {
        try {
            const fileBuffer = Buffer.from(await file.arrayBuffer());

            const readUserByIdResponse = await this.readById();
            if (!readUserByIdResponse.isSuccess || !readUserByIdResponse.user)
                throw new Error(readUserByIdResponse.message);

            const existingCvUrl = readUserByIdResponse.user.cvUrl;

            const newStoragePath = `cv_${Date.now()}.pdf`;

            const supabaseUploadResponse = await supabase.storage
                .from(SupabaseBucketName.CV)
                .upload(newStoragePath, fileBuffer, { contentType: file.type });

            if (supabaseUploadResponse.error) {
                console.error(supabaseUploadResponse.error);
                return {
                    isSuccess: false,
                    message: 'error while uploading to supabase',
                    statusCode: 500,
                };
            }

            const {
                data: { publicUrl },
            } = supabase.storage.from(SupabaseBucketName.CV).getPublicUrl(newStoragePath);

            const updateUserResponse = await this.update({
                cvUrl: publicUrl,
            } as UpdateUserDto);
            if (!updateUserResponse.isSuccess) {
                const supabaseResponse = await supabase.storage.from(SupabaseBucketName.CV).remove([newStoragePath]);

                if (supabaseResponse.error)
                    console.error(supabaseResponse.error);

                return updateUserResponse;
            }

            if (existingCvUrl && existingCvUrl.length !== 0) {
                const oldFileName = existingCvUrl.split('/').pop()?.split('?')[0];

                if (oldFileName) {
                    const { error } = await supabase.storage.from(SupabaseBucketName.CV).remove([oldFileName]);

                    if (error) console.error(error);
                }
            }

            return { isSuccess: true, message: 'cv uploaded', statusCode: 200 };
        } catch (error) {
            console.error(error);
            return { isSuccess: false, message: "internal server error", statusCode: 500 };
        }
    }

    static async deleteCv(): Promise<ResponseBase> {
        try {
            const readUserByIdResponse = await this.readById();
            if (!readUserByIdResponse.isSuccess || !readUserByIdResponse.user)
                throw new Error(readUserByIdResponse.message);

            const existingCvUrl = readUserByIdResponse.user.cvUrl;

            if (!existingCvUrl) {
                return { isSuccess: true, message: "there already isn't a cv", statusCode: 200 };
            }

            const updateUserResponse = await this.update({
                cvUrl: null,
            } as UpdateUserDto);
            if (!updateUserResponse.isSuccess) {
                throw new Error(updateUserResponse.message);
            }

            const fileName = existingCvUrl.split('/').pop()?.split('?')[0];

            if (fileName) {
                const { error } = await supabase.storage.from(SupabaseBucketName.CV).remove([fileName]);

                if (error) console.error(error);
            }

            return { isSuccess: true, message: 'cv deleted', statusCode: 200 };
        } catch (error) {
            console.error(error);
            return { isSuccess: false, message: "internal server error", statusCode: 500 };
        }
    }

    static async generateCv(): Promise<ResponseBase> {
        try {
            const readUserByIdResponse = await this.readById();
            if (!readUserByIdResponse.isSuccess || !readUserByIdResponse.user)
                throw new Error(readUserByIdResponse.message);

            const user = readUserByIdResponse.user;
            const existingCvUrl = user.cvUrl;

            const fileBuffer = await renderResumePdf(user);

            const newStoragePath = `cv_${Date.now()}.pdf`;

            const supabaseUploadResponse = await supabase.storage
                .from(SupabaseBucketName.CV)
                .upload(newStoragePath, fileBuffer, { contentType: 'application/pdf' });

            if (supabaseUploadResponse.error) {
                console.error(supabaseUploadResponse.error);
                return {
                    isSuccess: false,
                    message: 'error while uploading to supabase',
                    statusCode: 500,
                };
            }

            const {
                data: { publicUrl },
            } = supabase.storage.from(SupabaseBucketName.CV).getPublicUrl(newStoragePath);

            const updateUserResponse = await this.update({
                cvUrl: publicUrl,
            } as UpdateUserDto);
            if (!updateUserResponse.isSuccess) {
                const supabaseResponse = await supabase.storage.from(SupabaseBucketName.CV).remove([newStoragePath]);

                if (supabaseResponse.error)
                    console.error(supabaseResponse.error);

                return updateUserResponse;
            }

            if (existingCvUrl && existingCvUrl.length !== 0) {
                const oldFileName = existingCvUrl.split('/').pop()?.split('?')[0];

                if (oldFileName) {
                    const { error } = await supabase.storage.from(SupabaseBucketName.CV).remove([oldFileName]);

                    if (error) console.error(error);
                }
            }

            return { isSuccess: true, message: 'cv generated', statusCode: 200 };
        } catch (error) {
            console.error(error);
            return { isSuccess: false, message: "internal server error", statusCode: 500 };
        }
    }
}
