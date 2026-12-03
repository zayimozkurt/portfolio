/** Longest edge of the generated preview image, in px. */
const POSTER_MAX_EDGE = 1280;
/** Give up rather than hang the upload if the browser cannot decode the file. */
const TIMEOUT_MS = 10_000;

function waitFor(target: HTMLVideoElement, eventName: string): Promise<void> {
    return new Promise((resolve, reject) => {
        const timer = window.setTimeout(() => reject(new Error(`timed out waiting for ${eventName}`)), TIMEOUT_MS);
        target.addEventListener(
            eventName,
            () => {
                window.clearTimeout(timer);
                resolve();
            },
            { once: true }
        );
        target.addEventListener('error', () => reject(new Error('video could not be decoded')), { once: true });
    });
}

/**
 * Grabs a still frame from a local video file as a JPEG, to use as its preview
 * image. Done in the browser from the file being uploaded, so no server-side
 * video processing is needed. Resolves to null if the browser cannot do it —
 * the video then simply has no poster.
 */
export async function captureVideoPoster(file: File): Promise<File | null> {
    const objectUrl = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';

    try {
        const loaded = waitFor(video, 'loadeddata');
        video.src = objectUrl;
        await loaded;

        // A little way in, since many clips open on a black frame.
        const seeked = waitFor(video, 'seeked');
        video.currentTime = Number.isFinite(video.duration) ? Math.min(1, video.duration / 3) : 0;
        await seeked;

        const scale = Math.min(1, POSTER_MAX_EDGE / Math.max(video.videoWidth, video.videoHeight));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(video.videoWidth * scale);
        canvas.height = Math.round(video.videoHeight * scale);
        if (!canvas.width || !canvas.height) return null;

        canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height);

        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.82));
        if (!blob) return null;

        const baseName = file.name.replace(/\.[^.]+$/, '');
        return new File([blob], `${baseName}-poster.jpg`, { type: 'image/jpeg' });
    } catch {
        return null;
    } finally {
        video.removeAttribute('src');
        video.load();
        URL.revokeObjectURL(objectUrl);
    }
}
