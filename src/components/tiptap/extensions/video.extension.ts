import { mergeAttributes, Node } from '@tiptap/core';

declare module '@tiptap/core' {
    interface Commands<ReturnType> {
        video: {
            setVideo: (options: { src: string; poster?: string | null }) => ReturnType;
        };
    }
}

/**
 * An uploaded video file embedded in rich-text content. Rendered inside a
 * `.tiptap-video` wrapper, which is what the media lightbox hooks onto.
 */
export const Video = Node.create<{ controls: boolean }>({
    name: 'video',
    group: 'block',
    atom: true,
    draggable: true,

    addOptions() {
        // Off in the read-only viewer, where clicking a video opens the lightbox instead.
        return { controls: true };
    },

    addAttributes() {
        return {
            // Strip the preview-frame fragment added in renderHTML, so it never
            // ends up stored as part of the URL.
            src: { default: null, parseHTML: (element) => element.getAttribute('src')?.split('#')[0] ?? null },
            // Still frame captured at upload time, shown before playback starts.
            poster: { default: null },
        };
    },

    parseHTML() {
        return [{ tag: 'div.tiptap-video video[src]' }, { tag: 'video[src]' }];
    },

    renderHTML({ HTMLAttributes }) {
        const { src, poster } = HTMLAttributes as { src?: string | null; poster?: string | null };

        return [
            'div',
            { class: 'tiptap-video' },
            [
                'video',
                mergeAttributes(HTMLAttributes, {
                    // Videos uploaded before posters existed have none. The media
                    // fragment makes browsers that otherwise stay black until play
                    // (notably iOS Safari) load and show the first frame instead.
                    src: !poster && src ? `${src}#t=0.001` : src,
                    preload: 'metadata',
                    playsinline: 'true',
                    ...(this.options.controls ? { controls: 'true' } : {}),
                }),
            ],
        ];
    },

    addCommands() {
        return {
            setVideo:
                (options) =>
                ({ commands }) =>
                    commands.insertContent({ type: this.name, attrs: options }),
        };
    },
});
