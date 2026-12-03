'use client';

import { Button } from '@/components/Button';
import ScrollableRow from '@/components/ScrollableRow';
import { ToolbarIconButton } from '@/components/tiptap/ToolbarIconButton';
import { ADMIN_NAVBAR_HEIGHT } from '@/constants/navbar-height/admin-navbar-height.constant';
import { VISITOR_NAVBAR_HEIGHT } from '@/constants/navbar-height/visitor-navbar-height.constant';
import { ButtonSize } from '@/enums/button-size.enum';
import { ButtonVariant } from '@/enums/button-variant.enum';
import { useAppSelector } from '@/store/hooks';
import { ContentMediaUploadConfig } from '@/types/content-media-upload-config.interface';
import { captureVideoPoster } from '@/utils/capture-video-poster.util';
import { uploadContentImage, uploadContentVideo } from '@/utils/upload-content-media.util';
import { Editor, useEditorState } from '@tiptap/react';
import {
    Bold,
    Check,
    Clapperboard,
    Code,
    Film,
    Heading1,
    Heading2,
    ImagePlus,
    Italic,
    Link,
    List,
    ListOrdered,
    Minus,
    Unlink,
    X,
} from 'lucide-react';
import { ChangeEvent, useRef, useState } from 'react';

const ICON_SIZE = 16;

export default function EditorToolbar({
    editor,
    media,
    onSave,
    isSaving,
    onCancel,
}: {
    editor: Editor;
    media: ContentMediaUploadConfig;
    onSave?: () => void;
    isSaving?: boolean;
    onCancel?: () => void;
}) {
    const isAdmin = useAppSelector((state) => state.isAdmin);
    const [isUploadingImage, setIsUploadingImage] = useState(false);
    // null while idle, 0..1 while a video is uploading.
    const [videoUploadProgress, setVideoUploadProgress] = useState<number | null>(null);
    const imageInputRef = useRef<HTMLInputElement>(null);
    const videoInputRef = useRef<HTMLInputElement>(null);

    // Re-render on selection changes so the active states stay accurate.
    const active = useEditorState({
        editor,
        selector: ({ editor: e }) => ({
            bold: e.isActive('bold'),
            italic: e.isActive('italic'),
            heading1: e.isActive('heading', { level: 1 }),
            heading2: e.isActive('heading', { level: 2 }),
            bulletList: e.isActive('bulletList'),
            orderedList: e.isActive('orderedList'),
            codeBlock: e.isActive('codeBlock'),
            link: e.isActive('link'),
        }),
    });

    async function addImage(event: ChangeEvent<HTMLInputElement>) {
        const file = event.currentTarget.files?.[0];
        if (!file) return;

        setIsUploadingImage(true);
        try {
            const url = await uploadContentImage(media, file);
            editor.chain().focus().setImage({ src: url }).run();
        } catch (error) {
            alert(error instanceof Error ? error.message : 'Error uploading image');
        } finally {
            setIsUploadingImage(false);
            if (imageInputRef.current) imageInputRef.current.value = '';
        }
    }

    async function addVideo(event: ChangeEvent<HTMLInputElement>) {
        const file = event.currentTarget.files?.[0];
        if (!file) return;

        setVideoUploadProgress(0);
        try {
            const url = await uploadContentVideo(media, file, setVideoUploadProgress);
            const poster = await uploadVideoPoster(file);
            editor.chain().focus().setVideo({ src: url, poster }).run();
        } catch (error) {
            alert(error instanceof Error ? error.message : 'Error uploading video');
        } finally {
            setVideoUploadProgress(null);
            if (videoInputRef.current) videoInputRef.current.value = '';
        }
    }

    /** Best effort: a video without a preview image still works, so failures are swallowed. */
    async function uploadVideoPoster(file: File): Promise<string | null> {
        const posterFile = await captureVideoPoster(file);
        if (!posterFile) return null;

        try {
            return await uploadContentImage(media, posterFile);
        } catch {
            return null;
        }
    }

    function toggleLink() {
        if (editor.isActive('link')) {
            editor.chain().focus().unsetLink().run();
            return;
        }
        const input = window.prompt('URL:');
        if (!input) return;
        const href = /^\w+:\/\//.test(input) ? input : `https://${input}`;
        const { from, to } = editor.state.selection;
        if (from === to) {
            editor
                .chain()
                .focus()
                .insertContent({ type: 'text', text: href, marks: [{ type: 'link', attrs: { href, target: '_blank' } }] })
                .run();
        } else {
            editor.chain().focus().setLink({ href, target: '_blank' }).run();
        }
    }

    function addYoutubeVideo() {
        const input = window.prompt('Enter a YouTube link:');
        if (!input) return;
        const href = /^\w+:\/\//.test(input) ? input : `https://${input}`;
        editor.commands.setYoutubeVideo({ src: href });
    }

    const isUploadingVideo = videoUploadProgress !== null;

    return (
        <div
            className="sticky z-40 flex items-center gap-2 py-2 border-b border-border-muted bg-background"
            style={{ top: isAdmin ? ADMIN_NAVBAR_HEIGHT : VISITOR_NAVBAR_HEIGHT }}
        >
            {/* Scrolls sideways on narrow screens; Save/Cancel stay pinned on the right. */}
            <div className="flex-1 min-w-0">
                <ScrollableRow className="gap-1 pb-1">
                    <ToolbarIconButton label="Bold" isActive={active.bold} onClick={() => editor.chain().focus().toggleBold().run()}>
                        <Bold size={ICON_SIZE} />
                    </ToolbarIconButton>
                    <ToolbarIconButton label="Italic" isActive={active.italic} onClick={() => editor.chain().focus().toggleItalic().run()}>
                        <Italic size={ICON_SIZE} />
                    </ToolbarIconButton>
                    <ToolbarIconButton
                        label="Title"
                        isActive={active.heading1}
                        onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
                    >
                        <Heading1 size={ICON_SIZE} />
                    </ToolbarIconButton>
                    <ToolbarIconButton
                        label="Subtitle"
                        isActive={active.heading2}
                        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
                    >
                        <Heading2 size={ICON_SIZE} />
                    </ToolbarIconButton>
                    <ToolbarIconButton
                        label="Bulleted list"
                        isActive={active.bulletList}
                        onClick={() => editor.chain().focus().toggleBulletList().run()}
                    >
                        <List size={ICON_SIZE} />
                    </ToolbarIconButton>
                    <ToolbarIconButton
                        label="Numbered list"
                        isActive={active.orderedList}
                        onClick={() => editor.chain().focus().toggleOrderedList().run()}
                    >
                        <ListOrdered size={ICON_SIZE} />
                    </ToolbarIconButton>
                    <ToolbarIconButton
                        label="Code block"
                        isActive={active.codeBlock}
                        onClick={() => editor.chain().focus().toggleCodeBlock().run()}
                    >
                        <Code size={ICON_SIZE} />
                    </ToolbarIconButton>
                    <ToolbarIconButton label="Separator" onClick={() => editor.chain().focus().setHorizontalRule().run()}>
                        <Minus size={ICON_SIZE} />
                    </ToolbarIconButton>
                    <ToolbarIconButton label={active.link ? 'Remove link' : 'Link'} isActive={active.link} onClick={toggleLink}>
                        {active.link ? <Unlink size={ICON_SIZE} /> : <Link size={ICON_SIZE} />}
                    </ToolbarIconButton>
                    <ToolbarIconButton label="YouTube video" onClick={addYoutubeVideo}>
                        <Clapperboard size={ICON_SIZE} />
                    </ToolbarIconButton>
                    <ToolbarIconButton
                        label={isUploadingImage ? 'Uploading image…' : 'Upload image'}
                        disabled={isUploadingImage}
                        onClick={() => imageInputRef.current?.click()}
                    >
                        <ImagePlus size={ICON_SIZE} className={isUploadingImage ? 'animate-pulse' : ''} />
                    </ToolbarIconButton>
                    <ToolbarIconButton
                        label={isUploadingVideo ? 'Uploading video…' : 'Upload video'}
                        disabled={isUploadingVideo}
                        onClick={() => videoInputRef.current?.click()}
                    >
                        <Film size={ICON_SIZE} className={isUploadingVideo ? 'animate-pulse' : ''} />
                        {isUploadingVideo && <span className="tabular-nums">{Math.round(videoUploadProgress * 100)}%</span>}
                    </ToolbarIconButton>
                </ScrollableRow>

                <input ref={imageInputRef} type="file" accept="image/*" className="hidden" onChange={addImage} />
                <input ref={videoInputRef} type="file" accept="video/*" className="hidden" onChange={addVideo} />
            </div>

            {(onSave || onCancel) && (
                <div className="flex shrink-0 gap-2">
                    {onSave && (
                        <Button
                            onClick={onSave}
                            disabled={isSaving || isUploadingImage || isUploadingVideo}
                            variant={ButtonVariant.PRIMARY}
                            size={ButtonSize.SMALL}
                            aria-label="Save"
                            title="Save"
                        >
                            <Check size={ICON_SIZE} />
                            <span className="hidden sm:inline">{isSaving ? 'Saving...' : 'Save'}</span>
                        </Button>
                    )}

                    {onCancel && (
                        <Button
                            onClick={onCancel}
                            variant={ButtonVariant.SECONDARY}
                            size={ButtonSize.SMALL}
                            aria-label="Cancel"
                            title="Cancel"
                        >
                            <X size={ICON_SIZE} />
                            <span className="hidden sm:inline">Cancel</span>
                        </Button>
                    )}
                </div>
            )}
        </div>
    );
}
