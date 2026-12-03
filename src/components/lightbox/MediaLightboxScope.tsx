'use client';

import { MediaLightbox } from '@/components/lightbox/MediaLightbox';
import { LightboxMediaItem } from '@/types/lightbox-media-item.interface';
import { collectLightboxMedia, findLightboxMediaElement } from '@/utils/collect-lightbox-media.util';
import React, { useCallback, useRef, useState } from 'react';

/**
 * Makes every image, uploaded video and YouTube embed inside it open in the
 * media lightbox, browsable in page order. Media is discovered from the DOM at
 * click time, so whatever renders the content (TipTap, next/image…) needs no
 * knowledge of the lightbox. Disable it while the content is being edited.
 */
export function MediaLightboxScope({
    enabled = true,
    className,
    children,
}: {
    enabled?: boolean;
    className?: string;
    children: React.ReactNode;
}) {
    const rootRef = useRef<HTMLDivElement>(null);
    const [gallery, setGallery] = useState<{ items: LightboxMediaItem[]; index: number } | null>(null);

    function onClickCapture(event: React.MouseEvent) {
        const root = rootRef.current;
        if (!enabled || !root) return;

        const clicked = findLightboxMediaElement(event.target, root);
        if (!clicked) return;

        const { elements, items } = collectLightboxMedia(root);
        const index = elements.indexOf(clicked);
        if (index === -1) return;

        // Stop the click from also reaching the medium (e.g. toggling playback).
        event.preventDefault();
        event.stopPropagation();
        setGallery({ items, index });
    }

    const close = useCallback(() => setGallery(null), []);
    const changeIndex = useCallback(
        (index: number) => setGallery((previous) => (previous ? { ...previous, index } : previous)),
        []
    );

    return (
        <div
            ref={rootRef}
            className={className}
            data-lightbox-scope={enabled ? '' : undefined}
            onClickCapture={onClickCapture}
        >
            {children}

            {gallery && (
                <MediaLightbox items={gallery.items} index={gallery.index} onIndexChange={changeIndex} onClose={close} />
            )}
        </div>
    );
}
