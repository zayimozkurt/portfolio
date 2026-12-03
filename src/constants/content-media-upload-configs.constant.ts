import { ContentMediaUploadConfig } from '@/types/content-media-upload-config.interface';

export function getPortfolioItemMediaUploadConfig(portfolioItemId: string): ContentMediaUploadConfig {
    return {
        entityId: portfolioItemId,
        entityIdField: 'portfolioItemId',
        imageUploadUrl: '/api/admin/portfolio-item/image/upload',
        videoUploadUrlEndpoint: '/api/admin/portfolio-item/video/upload-url',
    };
}

export function getSkillMediaUploadConfig(skillId: string): ContentMediaUploadConfig {
    return {
        entityId: skillId,
        entityIdField: 'skillId',
        imageUploadUrl: '/api/admin/skill/image/upload',
        videoUploadUrlEndpoint: '/api/admin/skill/video/upload-url',
    };
}
