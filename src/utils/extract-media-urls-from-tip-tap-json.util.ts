const MEDIA_NODE_TYPES = new Set(['image', 'video']);

interface TipTapNode {
    type?: string;
    attrs?: { src?: unknown; poster?: unknown };
    content?: unknown;
}

/** Every uploaded-media URL (images, videos, video posters) a TipTap document still references. */
export function extractMediaUrlsFromTipTapJson(value: unknown): Set<string> {
    const urls = new Set<string>();
    if (!value || typeof value !== 'object') return urls;

    const node = value as TipTapNode;

    if (node.type && MEDIA_NODE_TYPES.has(node.type) && typeof node.attrs?.src === 'string') {
        urls.add(node.attrs.src);
    }

    // A video's preview image is stored alongside the content's images.
    if (node.type === 'video' && typeof node.attrs?.poster === 'string') {
        urls.add(node.attrs.poster);
    }

    if (Array.isArray(node.content)) {
        for (const child of node.content) {
            for (const url of extractMediaUrlsFromTipTapJson(child)) {
                urls.add(url);
            }
        }
    }

    return urls;
}
