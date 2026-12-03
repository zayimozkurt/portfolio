import { LightboxMediaKind } from '@/enums/lightbox-media-kind.enum';
import { LightboxMediaItem } from '@/types/lightbox-media-item.interface';

/**
 * Elements that open the lightbox: plain images, the wrapper around uploaded
 * videos, and the wrapper TipTap puts around YouTube embeds. Wrappers rather than
 * the <video>/<iframe> itself, because a click inside an iframe never reaches
 * the page — the wrapper carries a transparent overlay that catches it instead.
 */
const MEDIA_SELECTOR = 'img, .tiptap-video, [data-youtube-video]';

/** Opt-out marker for media that should not open the lightbox (placeholders, avatars…). */
export const LIGHTBOX_IGNORE_ATTRIBUTE = 'data-lightbox-ignore';

/** Overrides the src shown in the lightbox, e.g. the original behind an optimised next/image. */
export const LIGHTBOX_SRC_ATTRIBUTE = 'data-lightbox-src';

function toMediaItem(element: Element): LightboxMediaItem | null {
    if (element instanceof HTMLImageElement) {
        const src = element.getAttribute(LIGHTBOX_SRC_ATTRIBUTE) || element.currentSrc || element.src;
        return src ? { kind: LightboxMediaKind.IMAGE, src, alt: element.alt } : null;
    }

    if (element.matches('.tiptap-video')) {
        const video = element.querySelector('video');
        const src = video?.getAttribute('src');
        return src ? { kind: LightboxMediaKind.VIDEO, src, poster: video?.getAttribute('poster') ?? undefined } : null;
    }

    const src = element.querySelector('iframe')?.getAttribute('src');
    return src ? { kind: LightboxMediaKind.YOUTUBE, src } : null;
}

export function findLightboxMediaElement(target: EventTarget | null, root: HTMLElement): Element | null {
    if (!(target instanceof Element)) return null;

    const element = target.closest(MEDIA_SELECTOR);
    if (!element || !root.contains(element) || element.closest(`[${LIGHTBOX_IGNORE_ATTRIBUTE}]`)) return null;

    return element;
}

/** Every lightbox-able medium under `root`, in document (reading) order. */
export function collectLightboxMedia(root: HTMLElement): { elements: Element[]; items: LightboxMediaItem[] } {
    const elements: Element[] = [];
    const items: LightboxMediaItem[] = [];

    for (const element of root.querySelectorAll(MEDIA_SELECTOR)) {
        if (element.closest(`[${LIGHTBOX_IGNORE_ATTRIBUTE}]`)) continue;

        const item = toMediaItem(element);
        if (!item) continue;

        elements.push(element);
        items.push(item);
    }

    return { elements, items };
}

/** The embed URL with autoplay switched on, so the video starts when the lightbox opens. */
export function withYoutubeAutoplay(src: string): string {
    try {
        const url = new URL(src, window.location.href);
        url.searchParams.set('autoplay', '1');
        return url.toString();
    } catch {
        return src;
    }
}
