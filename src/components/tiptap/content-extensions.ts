import { Video } from '@/components/tiptap/extensions/video.extension';
import HorizontalRule from '@tiptap/extension-horizontal-rule';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import Youtube from '@tiptap/extension-youtube';
import StarterKit from '@tiptap/starter-kit';

/** One schema for both the editor and the viewer, so whatever can be written can be shown. */
export function getContentExtensions({ isEditable }: { isEditable: boolean }) {
    return [
        StarterKit,
        Image,
        Link.configure({ openOnClick: !isEditable }),
        HorizontalRule,
        Youtube.configure({ controls: true, nocookie: true }),
        Video.configure({ controls: isEditable }),
    ];
}
