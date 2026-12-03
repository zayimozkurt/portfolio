'use client';

import LoadingSpinner from '@/components/LoadingSpinner';
import { getContentExtensions } from '@/components/tiptap/content-extensions';
import EditorToolbar from '@/components/tiptap/TipTapEditorToolbar';
import { ContentMediaUploadConfig } from '@/types/content-media-upload-config.interface';
import { EditorContent, useEditor } from '@tiptap/react';

export default function ContentEditor({
    initialContent,
    onContentChange,
    media,
    onSave,
    isSaving,
    onCancel,
}: {
    initialContent?: any;
    onContentChange?: (content: any) => void;
    media: ContentMediaUploadConfig;
    onSave?: () => void;
    isSaving?: boolean;
    onCancel?: () => void;
}) {
    const editor = useEditor({
        immediatelyRender: false,
        extensions: getContentExtensions({ isEditable: true }),
        content: initialContent || '',
        editorProps: {
            attributes: {
                class: 'prose prose-sm sm:prose dark:prose-invert mx-auto focus:outline-none min-h-[500px] p-4',
            },
        },
        onUpdate: ({ editor }) => {
            if (onContentChange) {
                onContentChange(editor.getJSON());
            }
        },
    });

    return editor ? (
        <div>
            <EditorToolbar editor={editor} media={media} onSave={onSave} isSaving={isSaving} onCancel={onCancel} />
            <EditorContent editor={editor} />
        </div>
    ) : (
        <LoadingSpinner />
    );
}
