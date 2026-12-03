import { SupabaseBucketName } from '@/enums/supabase-bucket-name.enum';
import { Prisma } from '@/generated/client';
import { InputJsonValue } from '@/generated/client/runtime/library';
import { CleanUpOrphanedSkillImagesDto } from '@/types/dto/skill/clean-up-orphaned-skill-images.dto';
import { CreateSkillDto } from '@/types/dto/skill/create-skill.dto';
import { ReorderSkillsDto } from '@/types/dto/skill/reorder-skills.dto';
import { UpdateSkillDto } from '@/types/dto/skill/update-skill.dto';
import { UploadSkillImageDto } from '@/types/dto/skill/upload-skill-image.dto';
import { ResponseBase } from '@/types/response/response-base';
import { ReadSingleSkillResponse } from '@/types/response/skill/read-single-skill.response';
import { CreateVideoUploadUrlResponse } from '@/types/response/content-media/create-video-upload-url.response';
import { UploadContentImageResponse } from '@/types/response/content-media/upload-content-image.response';
import { TransactionClient } from '@/types/transaction-client.type';
import { ContentMediaStorage } from '@/services/storage/content-media-storage';
import { CreateVideoUploadUrlDto } from '@/types/dto/content-media/create-video-upload-url.dto';
import { getUserId } from '@/utils/get-user-id.util';
import { prisma } from 'prisma/prisma-client';

const skillMediaStorage = new ContentMediaStorage(SupabaseBucketName.SKILL_IMAGES);

export class SkillService {
    private constructor() {}

    static async create(dto: CreateSkillDto): Promise<ResponseBase> {
        try {
            const userId = await getUserId();

            const duplicateSkill = await prisma.skill.findFirst({
                where: {
                    userId,
                    name: dto.name
                }
            });

            if (duplicateSkill)
                return {
                    isSuccess: false,
                    message: `Failed! A skill with name ${dto.name} already exists.`,
                    statusCode: 409,
                };

            await prisma.$transaction(async (tx: TransactionClient) => {
                await tx.skill.updateMany({
                    where: { userId },
                    data: { order: { increment: 1 } },
                });

                await tx.skill.create({
                    data: {
                        userId,
                        name: dto.name,
                        order: 0,
                        content: Prisma.JsonNull,
                    },
                });
            });

            return { isSuccess: true, message: 'skill created', statusCode: 201 };
        } catch (error) {
            console.error(error);
            return { isSuccess: false, message: "internal server error", statusCode: 500 };
        }
    }

    static async readById(id: string): Promise<ReadSingleSkillResponse> {
        try {
            const skill = await prisma.skill.findUnique({ where: { id }, relationLoadStrategy: 'join', include: { experiences: true, educations: true, portfolioItems: true } });

            if (!skill) return { isSuccess: false, message: "skill couldn't be read", statusCode: 404 };

            return { isSuccess: true, message: 'skill read', skill, statusCode: 200 };
        } catch (error) {
            console.error(error);
            return { isSuccess: false, message: "internal server error", statusCode: 500 };
        }
    }

    static async updateById(id: string, dto: UpdateSkillDto): Promise<ResponseBase> {
        try {
            const userId = await getUserId();

            const skill = await prisma.skill.findUnique({ where: { id } });

            if (!skill) {
                return { isSuccess: false, message: 'skill not found', statusCode: 404 };
            }

            const { name, content, ...restOfDto } = dto;

            const duplicateSkill = await prisma.skill.findFirst({
                where: {
                    userId,
                    name,
                    NOT: { id }
                }
            });

            if (duplicateSkill)
                return {
                    isSuccess: false,
                    message: `Failed! A skill with name ${name} already exists.`,
                    statusCode: 409,
                };

            await prisma.skill.update({
                where: { id },
                data: {
                    name: name ?? skill.name,
                    content: content !== undefined ? (content as InputJsonValue) : undefined,
                    ...restOfDto,
                },
            });

            if (content) {
                SkillService
                    .cleanUpOrphanedImages({
                        skillId: id,
                        content,
                    })
                    .catch(console.error);
            }

            return { isSuccess: true, message: 'skill updated', statusCode: 200 };
        } catch (error) {
            console.error(error);
            return { isSuccess: false, message: "internal server error", statusCode: 500 };
        }
    }

    static async deleteById(id: string): Promise<ResponseBase> {
        try {
            const skill = await prisma.skill.findUnique({ where: { id } });
            if (!skill) {
                return { isSuccess: false, message: 'skill not found', statusCode: 404 };
            }

            await prisma.$transaction(async (tx: TransactionClient) => {
                await tx.skill.delete({ where: { id } });

                await tx.skill.updateMany({
                    where: {
                        userId: skill.userId,
                        order: { gt: skill.order },
                    },
                    data: {
                        order: { decrement: 1 },
                    },
                });
            });

            await skillMediaStorage.removeAll(id);

            return { isSuccess: true, message: 'skill deleted', statusCode: 200 };
        } catch (error) {
            console.error(error);
            return { isSuccess: false, message: "internal server error", statusCode: 500 };
        }
    }

    static async reorder(dto: ReorderSkillsDto): Promise<ResponseBase> {
        try {
            await prisma.$transaction(
                dto.orderedIds.map((id, index) => prisma.skill.update({ where: { id }, data: { order: index } }))
            );

            return { isSuccess: true, message: 'skills reordered', statusCode: 200 };
        } catch (error) {
            console.error(error);
            return { isSuccess: false, message: "internal server error", statusCode: 500 };
        }
    }

    static async uploadImage(file: File, dto: UploadSkillImageDto): Promise<UploadContentImageResponse> {
        try {
            const skill = await prisma.skill.findUnique({ where: { id: dto.skillId }, select: { id: true } });
            if (!skill) return { isSuccess: false, message: 'skill not found', statusCode: 404 };

            return await skillMediaStorage.uploadImage(dto.skillId, file);
        } catch (error) {
            console.error(error);
            return { isSuccess: false, message: "internal server error", statusCode: 500 };
        }
    }

    static async createVideoUploadUrl(dto: CreateVideoUploadUrlDto): Promise<CreateVideoUploadUrlResponse> {
        try {
            const skill = await prisma.skill.findUnique({ where: { id: dto.entityId }, select: { id: true } });
            if (!skill) return { isSuccess: false, message: 'skill not found', statusCode: 404 };

            return await skillMediaStorage.createVideoUploadUrl(dto.entityId, dto.fileName, dto.contentType, dto.size);
        } catch (error) {
            console.error(error);
            return { isSuccess: false, message: "internal server error", statusCode: 500 };
        }
    }

    static async cleanUpOrphanedImages(dto: CleanUpOrphanedSkillImagesDto): Promise<ResponseBase> {
        if (typeof dto.content !== 'object' || (dto.content as { type: string }).type !== 'doc') {
            return { isSuccess: false, message: 'content is not in intended form', statusCode: 400 };
        }

        try {
            return await skillMediaStorage.removeOrphans(dto.skillId, dto.content);
        } catch (error) {
            console.error(error);
            return { isSuccess: false, message: "internal server error", statusCode: 500 };
        }
    }
}
