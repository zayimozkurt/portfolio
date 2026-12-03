import { MAX_CONTENT_VIDEO_BYTES } from '@/constants/content-media-limits.constant';
import { ContentMediaUploadConfig } from '@/types/content-media-upload-config.interface';
import { CreateVideoUploadUrlResponse } from '@/types/response/content-media/create-video-upload-url.response';
import { UploadContentImageResponse } from '@/types/response/content-media/upload-content-image.response';

/** Resolves to the uploaded file's public URL, or throws with a message fit to show the user. */
export async function uploadContentImage(config: ContentMediaUploadConfig, file: File): Promise<string> {
    if (!file.type.startsWith('image/')) throw new Error('File must be an image');

    const formData = new FormData();
    formData.append('file', file);
    formData.append(config.entityIdField, config.entityId);

    const response: UploadContentImageResponse = await (
        await fetch(config.imageUploadUrl, { method: 'POST', body: formData })
    ).json();

    if (!response.isSuccess || !response.url) throw new Error(response.message || 'Upload failed');

    return response.url;
}

/**
 * Two steps: our API authorises the upload and returns a one-time URL, then the
 * browser sends the file straight to storage. XHR rather than fetch because only
 * XHR reports upload progress, which matters for files this size.
 */
export async function uploadContentVideo(
    config: ContentMediaUploadConfig,
    file: File,
    onProgress?: (fraction: number) => void
): Promise<string> {
    if (!file.type.startsWith('video/')) throw new Error('File must be a video');
    if (file.size > MAX_CONTENT_VIDEO_BYTES)
        throw new Error(`Video must be ${MAX_CONTENT_VIDEO_BYTES / 1_000_000} MB or smaller`);

    const response: CreateVideoUploadUrlResponse = await (
        await fetch(config.videoUploadUrlEndpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                entityId: config.entityId,
                fileName: file.name,
                contentType: file.type,
                size: file.size,
            }),
        })
    ).json();

    if (!response.isSuccess || !response.uploadUrl || !response.url)
        throw new Error(response.message || 'Upload failed');

    const { uploadUrl, url } = response;

    await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('PUT', uploadUrl);
        xhr.setRequestHeader('Content-Type', file.type);
        xhr.upload.onprogress = (event) => {
            if (event.lengthComputable) onProgress?.(event.loaded / event.total);
        };
        xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error('Video upload failed')));
        xhr.onerror = () => reject(new Error('Video upload failed'));
        xhr.send(file);
    });

    return url;
}
