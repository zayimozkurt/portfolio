import { TESTIMONIAL_QUOTE_CHAR_LIMIT, TESTIMONIAL_TEXT_FIELD_CHAR_LIMIT } from '@/constants/testimonial-limits.constant';
import { IsEmail, IsNotEmpty, IsOptional, IsString, IsUrl, MaxLength, ValidateIf } from 'class-validator';

export class CreateTestimonialDto {
    @IsString()
    @IsNotEmpty()
    @MaxLength(TESTIMONIAL_TEXT_FIELD_CHAR_LIMIT)
    fullName!: string;

    @IsEmail()
    email!: string;

    @IsString()
    @IsNotEmpty()
    @MaxLength(TESTIMONIAL_TEXT_FIELD_CHAR_LIMIT)
    role!: string;

    @IsString()
    @IsOptional()
    @MaxLength(TESTIMONIAL_TEXT_FIELD_CHAR_LIMIT)
    company?: string;

    @IsString()
    @IsNotEmpty()
    @MaxLength(TESTIMONIAL_QUOTE_CHAR_LIMIT)
    quote!: string;

    // An empty string means "no link"; only a non-empty value has to be a URL.
    @IsOptional()
    @ValidateIf((dto: CreateTestimonialDto) => !!dto.link)
    @IsUrl({ require_protocol: true }, { message: 'link must be a full URL, e.g. https://…' })
    link?: string;
}
