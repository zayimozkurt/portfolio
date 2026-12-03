import { ContentMediaFolder } from '@/enums/content-media-folder.enum';
import { SupabaseBucketName } from '@/enums/supabase-bucket-name.enum';
import { CreateTestimonialDto } from '@/types/dto/testimonial/create-testimonial.dto';
import { ReorderTestimonialsDto } from '@/types/dto/testimonial/reorder-testimonials.dto';
import { UpdateTestimonialDto } from '@/types/dto/testimonial/update-testimonial.dto';
import { ResponseBase } from '@/types/response/response-base';
import { CreateTestimonialResponse } from '@/types/response/testimonial/create-testimonial.response';
import { TransactionClient } from '@/types/transaction-client.type';
import { getUserId } from '@/utils/get-user-id.util';
import { supabase } from '@/utils/supabase-client';
import { prisma } from 'prisma/prisma-client';

const BUCKET = SupabaseBucketName.TESTIMONIAL_IMAGES;

/** Optional text fields arrive as '' when cleared in the form; store those as null. */
function toNullable(value: string | undefined): string | null | undefined {
    if (value === undefined) return undefined;
    const trimmed = value.trim();
    return trimmed.length === 0 ? null : trimmed;
}

/** Storage path of a public URL in the testimonial bucket, e.g. `<id>/images/<file>`. */
function storagePathFromPublicUrl(url: string): string | null {
    const marker = `/${BUCKET}/`;
    const index = url.indexOf(marker);
    return index === -1 ? null : decodeURIComponent(url.slice(index + marker.length).split('?')[0]);
}

export class TestimonialService {
    private constructor() {}

    static async create(dto: CreateTestimonialDto): Promise<CreateTestimonialResponse> {
        try {
            const userId = await getUserId();

            const testimonial = await prisma.$transaction(async (tx: TransactionClient) => {
                const count = await tx.testimonial.count({ where: { userId } });

                return tx.testimonial.create({
                    data: {
                        userId,
                        fullName: dto.fullName.trim(),
                        email: dto.email.trim(),
                        role: dto.role.trim(),
                        company: toNullable(dto.company),
                        quote: dto.quote.trim(),
                        link: toNullable(dto.link),
                        order: count,
                    },
                    select: { id: true },
                });
            });

            return { isSuccess: true, message: 'testimonial created', id: testimonial.id, statusCode: 201 };
        } catch (error) {
            console.error(error);
            return { isSuccess: false, message: 'internal server error', statusCode: 500 };
        }
    }

    static async updateById(id: string, dto: UpdateTestimonialDto): Promise<ResponseBase> {
        try {
            const testimonial = await prisma.testimonial.findUnique({ where: { id }, select: { id: true } });
            if (!testimonial) return { isSuccess: false, message: 'testimonial not found', statusCode: 404 };

            await prisma.testimonial.update({
                where: { id },
                data: {
                    fullName: dto.fullName?.trim(),
                    email: dto.email?.trim(),
                    role: dto.role?.trim(),
                    company: toNullable(dto.company),
                    quote: dto.quote?.trim(),
                    link: toNullable(dto.link),
                },
            });

            return { isSuccess: true, message: 'testimonial updated', statusCode: 200 };
        } catch (error) {
            console.error(error);
            return { isSuccess: false, message: 'internal server error', statusCode: 500 };
        }
    }

    static async deleteById(id: string): Promise<ResponseBase> {
        try {
            const testimonial = await prisma.testimonial.findUnique({ where: { id } });
            if (!testimonial) return { isSuccess: false, message: 'testimonial not found', statusCode: 404 };

            await prisma.$transaction(async (tx: TransactionClient) => {
                await tx.testimonial.delete({ where: { id } });

                await tx.testimonial.updateMany({
                    where: { userId: testimonial.userId, order: { gt: testimonial.order } },
                    data: { order: { decrement: 1 } },
                });
            });

            await this.removeStoredImages(id);

            return { isSuccess: true, message: 'testimonial deleted', statusCode: 200 };
        } catch (error) {
            console.error(error);
            return { isSuccess: false, message: 'internal server error', statusCode: 500 };
        }
    }

    static async reorder(dto: ReorderTestimonialsDto): Promise<ResponseBase> {
        try {
            await prisma.$transaction(
                dto.orderedIds.map((id, index) => prisma.testimonial.update({ where: { id }, data: { order: index } }))
            );

            return { isSuccess: true, message: 'testimonials reordered', statusCode: 200 };
        } catch (error) {
            console.error(error);
            return { isSuccess: false, message: 'internal server error', statusCode: 500 };
        }
    }

    static async upsertImage(id: string, file: File): Promise<ResponseBase> {
        try {
            if (!file.type.startsWith('image/'))
                return { isSuccess: false, message: 'file must be an image', statusCode: 400 };

            const testimonial = await prisma.testimonial.findUnique({ where: { id }, select: { imageUrl: true } });
            if (!testimonial) return { isSuccess: false, message: 'testimonial not found', statusCode: 404 };

            const sanitizedFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
            const newPath = `${id}/${ContentMediaFolder.IMAGES}/${Date.now()}_${sanitizedFileName}`;

            const { error: uploadError } = await supabase.storage
                .from(BUCKET)
                .upload(newPath, Buffer.from(await file.arrayBuffer()), { contentType: file.type });

            if (uploadError) {
                console.error(uploadError);
                return { isSuccess: false, message: 'error while uploading to supabase', statusCode: 500 };
            }

            const { publicUrl } = supabase.storage.from(BUCKET).getPublicUrl(newPath).data;

            try {
                await prisma.testimonial.update({ where: { id }, data: { imageUrl: publicUrl } });
            } catch (error) {
                await supabase.storage.from(BUCKET).remove([newPath]);
                throw error;
            }

            await this.removeImageAt(testimonial.imageUrl);

            return { isSuccess: true, message: 'photo uploaded', statusCode: 200 };
        } catch (error) {
            console.error(error);
            return { isSuccess: false, message: 'internal server error', statusCode: 500 };
        }
    }

    static async deleteImage(id: string): Promise<ResponseBase> {
        try {
            const testimonial = await prisma.testimonial.findUnique({ where: { id }, select: { imageUrl: true } });
            if (!testimonial) return { isSuccess: false, message: 'testimonial not found', statusCode: 404 };
            if (!testimonial.imageUrl) return { isSuccess: true, message: "there already isn't a photo", statusCode: 200 };

            await prisma.testimonial.update({ where: { id }, data: { imageUrl: null } });
            await this.removeImageAt(testimonial.imageUrl);

            return { isSuccess: true, message: 'photo deleted', statusCode: 200 };
        } catch (error) {
            console.error(error);
            return { isSuccess: false, message: 'internal server error', statusCode: 500 };
        }
    }

    private static async removeImageAt(url: string | null): Promise<void> {
        const path = url ? storagePathFromPublicUrl(url) : null;
        if (!path) return;

        const { error } = await supabase.storage.from(BUCKET).remove([path]);
        if (error) console.error(error);
    }

    private static async removeStoredImages(id: string): Promise<void> {
        const folder = `${id}/${ContentMediaFolder.IMAGES}`;
        const { data } = await supabase.storage.from(BUCKET).list(folder);
        const paths = (data ?? []).filter((entry) => entry.id !== null).map((entry) => `${folder}/${entry.name}`);
        if (paths.length === 0) return;

        const { error } = await supabase.storage.from(BUCKET).remove(paths);
        if (error) console.error(error);
    }
}
