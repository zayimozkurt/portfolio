import { TESTIMONIAL_QUOTE_CHAR_LIMIT, TESTIMONIAL_TEXT_FIELD_CHAR_LIMIT } from '@/constants/testimonial-limits.constant';
import { IsEmail, IsNotEmpty, IsOptional, IsString, IsUrl, MaxLength, ValidateIf } from 'class-validator';

export class UpdateTestimonialDto {
    @IsString()
    @IsNotEmpty()
    @IsOptional()
    @MaxLength(TESTIMONIAL_TEXT_FIELD_CHAR_LIMIT)
    fullName?: string;

    @IsEmail()
    @IsOptional()
    email?: string;

    @IsString()
    @IsNotEmpty()
    @IsOptional()
    @MaxLength(TESTIMONIAL_TEXT_FIELD_CHAR_LIMIT)
    role?: string;

    @IsString()
    @IsOptional()
    @MaxLength(TESTIMONIAL_TEXT_FIELD_CHAR_LIMIT)
    company?: string;

    @IsString()
    @IsNotEmpty()
    @IsOptional()
    @MaxLength(TESTIMONIAL_QUOTE_CHAR_LIMIT)
    quote?: string;

    @IsOptional()
    @ValidateIf((dto: UpdateTestimonialDto) => !!dto.link)
    @IsUrl({ require_protocol: true }, { message: 'link must be a full URL, e.g. https://…' })
    link?: string;
}
