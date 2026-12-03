import { ArrayNotEmpty, IsArray, IsString } from 'class-validator';

export class ReorderTestimonialsDto {
    @IsArray()
    @IsString({ each: true })
    @ArrayNotEmpty()
    orderedIds!: string[];
}
