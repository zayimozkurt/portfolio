import { PASSWORD_MIN_LENGTH } from '@/constants/password-min-length.constant';
import { IsNotEmpty, IsString, MinLength } from 'class-validator';

export class ChangePasswordDto {
    @IsString()
    @IsNotEmpty()
    currentPassword!: string;

    @IsString()
    @MinLength(PASSWORD_MIN_LENGTH, { message: `new password must be at least ${PASSWORD_MIN_LENGTH} characters` })
    newPassword!: string;
}
