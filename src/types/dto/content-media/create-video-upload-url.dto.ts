import { IsInt, IsNotEmpty, IsPositive, IsString } from 'class-validator';

/** Shared by every entity whose content can hold videos; the entity id comes from the route. */
export class CreateVideoUploadUrlDto {
    @IsString()
    @IsNotEmpty()
    entityId!: string;

    @IsString()
    @IsNotEmpty()
    fileName!: string;

    @IsString()
    @IsNotEmpty()
    contentType!: string;

    @IsInt()
    @IsPositive()
    size!: number;
}
