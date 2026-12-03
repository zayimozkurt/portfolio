import { MAX_CONTENT_VIDEO_BYTES } from '@/constants/content-media-limits.constant';
import { ContentMediaFolder } from '@/enums/content-media-folder.enum';
import { SupabaseBucketName } from '@/enums/supabase-bucket-name.enum';
import { ResponseBase } from '@/types/response/response-base';
import { CreateVideoUploadUrlResponse } from '@/types/response/content-media/create-video-upload-url.response';
import { UploadContentImageResponse } from '@/types/response/content-media/upload-content-image.response';
import { extractMediaUrlsFromTipTapJson } from '@/utils/extract-media-urls-from-tip-tap-json.util';
import { supabase } from '@/utils/supabase-client';

const LIST_LIMIT = 1000;

/**
 * Storage for the media embedded in an entity's rich-text content (portfolio
 * items, skills). Everything for one entity lives under `<entityId>/`, with
 * images and videos in their own sub-folders:
 *
 *     <entityId>/images/<timestamp>_<name>
 *     <entityId>/videos/<timestamp>_<name>
 *
 * Files sitting directly in `<entityId>/` predate the sub-folders. They are still
 * cleaned up, except for the ones matching `preservedRootPrefixes` (e.g. a
 * portfolio item's cover image), which are not part of the content.
 */
export class ContentMediaStorage {
    constructor(
        private readonly bucket: SupabaseBucketName,
        private readonly preservedRootPrefixes: string[] = []
    ) {}

    async uploadImage(entityId: string, file: File): Promise<UploadContentImageResponse> {
        if (!file.type.startsWith('image/')) {
            return { isSuccess: false, message: 'file must be an image', statusCode: 400 };
        }

        const storagePath = this.buildPath(entityId, ContentMediaFolder.IMAGES, file.name);

        const { error } = await supabase.storage
            .from(this.bucket)
            .upload(storagePath, Buffer.from(await file.arrayBuffer()), { contentType: file.type });

        if (error) {
            console.error(error);
            return { isSuccess: false, message: error.message, statusCode: 500 };
        }

        return { isSuccess: true, message: 'image uploaded', url: this.publicUrl(storagePath), statusCode: 200 };
    }

    /**
     * Videos are too large to pass through a serverless function (Vercel caps
     * request bodies at ~4.5 MB), so the server only authorises the upload: it
     * hands back a one-time signed URL and the browser sends the file straight to
     * Supabase. The bucket's own size and MIME limits are enforced there as well.
     */
    async createVideoUploadUrl(
        entityId: string,
        fileName: string,
        contentType: string,
        size: number
    ): Promise<CreateVideoUploadUrlResponse> {
        if (!contentType.startsWith('video/')) {
            return { isSuccess: false, message: 'file must be a video', statusCode: 400 };
        }

        if (size > MAX_CONTENT_VIDEO_BYTES) {
            return {
                isSuccess: false,
                message: `video must be ${MAX_CONTENT_VIDEO_BYTES / 1_000_000} MB or smaller`,
                statusCode: 413,
            };
        }

        const storagePath = this.buildPath(entityId, ContentMediaFolder.VIDEOS, fileName);

        const { data, error } = await supabase.storage.from(this.bucket).createSignedUploadUrl(storagePath);

        if (error || !data) {
            console.error(error);
            return { isSuccess: false, message: 'could not prepare the upload', statusCode: 500 };
        }

        return {
            isSuccess: true,
            message: 'upload url created',
            uploadUrl: data.signedUrl,
            url: this.publicUrl(storagePath),
            statusCode: 200,
        };
    }

    /** Removes every uploaded file the given content no longer references. */
    async removeOrphans(entityId: string, content: unknown): Promise<ResponseBase> {
        const paths = await this.listContentPaths(entityId);
        if (paths.length === 0) return { isSuccess: true, message: 'no orphaned media to remove', statusCode: 200 };

        const referencedUrls = extractMediaUrlsFromTipTapJson(content);
        const orphanedPaths = paths.filter((path) => !referencedUrls.has(this.publicUrl(path)));

        if (orphanedPaths.length > 0) {
            const { error } = await supabase.storage.from(this.bucket).remove(orphanedPaths);
            if (error) console.error(error);
        }

        return { isSuccess: true, message: 'orphaned media removed', statusCode: 200 };
    }

    /** Removes everything stored for the entity, preserved root files included. */
    async removeAll(entityId: string): Promise<void> {
        const paths = [...(await this.listContentPaths(entityId)), ...(await this.listPreservedRootPaths(entityId))];
        if (paths.length === 0) return;

        const { error } = await supabase.storage.from(this.bucket).remove(paths);
        if (error) console.error(error);
    }

    private buildPath(entityId: string, folder: ContentMediaFolder, fileName: string): string {
        const sanitizedFileName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
        return `${entityId}/${folder}/${Date.now()}_${sanitizedFileName}`;
    }

    private publicUrl(path: string): string {
        return supabase.storage.from(this.bucket).getPublicUrl(path).data.publicUrl;
    }

    /** Files (not sub-folders) directly inside `folder`, as full paths. */
    private async listFiles(folder: string): Promise<string[]> {
        const { data, error } = await supabase.storage.from(this.bucket).list(folder, { limit: LIST_LIMIT });
        if (error) console.error(error);

        // Supabase lists sub-folders alongside files; folders have no id.
        return (data ?? []).filter((entry) => entry.id !== null).map((entry) => `${folder}/${entry.name}`);
    }

    private isPreserved(path: string): boolean {
        const name = path.split('/').pop() ?? '';
        return this.preservedRootPrefixes.some((prefix) => name.startsWith(prefix));
    }

    private async listContentPaths(entityId: string): Promise<string[]> {
        const [legacyRootFiles, images, videos] = await Promise.all([
            this.listFiles(entityId),
            this.listFiles(`${entityId}/${ContentMediaFolder.IMAGES}`),
            this.listFiles(`${entityId}/${ContentMediaFolder.VIDEOS}`),
        ]);

        return [...legacyRootFiles.filter((path) => !this.isPreserved(path)), ...images, ...videos];
    }

    private async listPreservedRootPaths(entityId: string): Promise<string[]> {
        return (await this.listFiles(entityId)).filter((path) => this.isPreserved(path));
    }
}
