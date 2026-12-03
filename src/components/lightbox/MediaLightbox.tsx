'use client';

import { LightboxMediaKind } from '@/enums/lightbox-media-kind.enum';
import { useNavbarHeight } from '@/hooks/use-navbar-height';
import { LightboxMediaItem } from '@/types/lightbox-media-item.interface';
import { withYoutubeAutoplay } from '@/utils/collect-lightbox-media.util';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import React, { useCallback, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

/** Horizontal finger travel (px) that counts as a swipe to the next/previous item. */
const SWIPE_THRESHOLD = 50;

/**
 * Full-viewport media viewer. It covers and blurs the page but starts below the
 * navbar, which stays usable. Arrows (or ←/→, or a swipe) move between the
 * page's media; ×, Esc or a click on the backdrop closes it.
 */
export function MediaLightbox({
    items,
    index,
    onIndexChange,
    onClose,
}: {
    items: LightboxMediaItem[];
    index: number;
    onIndexChange: (index: number) => void;
    onClose: () => void;
}) {
    const navbarHeight = useNavbarHeight();
    const closeButtonRef = useRef<HTMLButtonElement>(null);
    const touchStartX = useRef<number | null>(null);

    const hasMany = items.length > 1;
    const item = items[index];

    const showPrevious = useCallback(
        () => onIndexChange((index - 1 + items.length) % items.length),
        [index, items.length, onIndexChange]
    );
    const showNext = useCallback(() => onIndexChange((index + 1) % items.length), [index, items.length, onIndexChange]);

    useEffect(() => {
        function onKeyDown(event: KeyboardEvent) {
            if (event.key === 'Escape') onClose();
            else if (event.key === 'ArrowLeft' && hasMany) showPrevious();
            else if (event.key === 'ArrowRight' && hasMany) showNext();
        }

        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [hasMany, onClose, showNext, showPrevious]);

    // Lock page scroll while open, and hand focus back to where it was on close.
    useEffect(() => {
        const previouslyFocused = document.activeElement as HTMLElement | null;
        const previousOverflow = document.body.style.overflow;

        document.body.style.overflow = 'hidden';
        closeButtonRef.current?.focus();

        return () => {
            document.body.style.overflow = previousOverflow;
            previouslyFocused?.focus?.();
        };
    }, []);

    function onTouchStart(event: React.TouchEvent) {
        touchStartX.current = event.touches[0].clientX;
    }

    function onTouchEnd(event: React.TouchEvent) {
        if (touchStartX.current === null || !hasMany) return;

        const deltaX = event.changedTouches[0].clientX - touchStartX.current;
        touchStartX.current = null;

        if (deltaX > SWIPE_THRESHOLD) showPrevious();
        else if (deltaX < -SWIPE_THRESHOLD) showNext();
    }

    if (!item) return null;

    // Leaves room for the counter below and some breathing space above.
    const mediaMaxHeight = `calc(100dvh - ${navbarHeight}px - 6rem)`;

    const arrowClassName =
        'absolute top-1/2 -translate-y-1/2 z-10 w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center rounded-full ' +
        'bg-surface/80 border border-border-muted text-text-primary shadow-md cursor-pointer hover:bg-surface-tertiary duration-150';

    return createPortal(
        <div
            role="dialog"
            aria-modal="true"
            aria-label="Media viewer"
            className="fixed inset-x-0 bottom-0 z-[45] flex items-center justify-center bg-background/70 backdrop-blur-lg"
            style={{ top: navbarHeight }}
            onClick={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
        >
            <button
                ref={closeButtonRef}
                type="button"
                onClick={onClose}
                aria-label="Close"
                title="Close (Esc)"
                className="absolute top-3 right-3 z-10 w-10 h-10 flex items-center justify-center rounded-full bg-surface/80 border border-border-muted text-text-primary shadow-md cursor-pointer hover:bg-surface-tertiary duration-150"
            >
                <X size={20} />
            </button>

            {hasMany && (
                <button type="button" onClick={showPrevious} aria-label="Previous" className={`${arrowClassName} left-2 sm:left-4`}>
                    <ChevronLeft size={24} />
                </button>
            )}

            <div
                className="w-full h-full flex items-center justify-center px-2 sm:px-20 pointer-events-none"
                // The wrapper ignores clicks so the backdrop around the media still closes the viewer.
            >
                <div key={`${index}-${item.src}`} className="pointer-events-auto max-w-full">
                    {item.kind === LightboxMediaKind.IMAGE && (
                        // eslint-disable-next-line @next/next/no-img-element -- arbitrary remote URLs at natural size
                        <img
                            src={item.src}
                            alt={item.alt ?? ''}
                            className="block max-w-full w-auto h-auto object-contain rounded-lg shadow-2xl select-none"
                            style={{ maxHeight: mediaMaxHeight }}
                            draggable={false}
                        />
                    )}

                    {item.kind === LightboxMediaKind.VIDEO && (
                        <video
                            src={item.src}
                            poster={item.poster}
                            controls
                            autoPlay
                            playsInline
                            className="block max-w-full rounded-lg shadow-2xl bg-black"
                            style={{ maxHeight: mediaMaxHeight }}
                        />
                    )}

                    {item.kind === LightboxMediaKind.YOUTUBE && (
                        <iframe
                            src={withYoutubeAutoplay(item.src)}
                            title="YouTube video"
                            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                            allowFullScreen
                            className="block aspect-video rounded-lg shadow-2xl bg-black"
                            // As wide as fits, without growing taller than the space available.
                            style={{ width: `min(1100px, calc(100vw - 1rem), calc((${mediaMaxHeight}) * 16 / 9))` }}
                        />
                    )}
                </div>
            </div>

            {hasMany && (
                <button type="button" onClick={showNext} aria-label="Next" className={`${arrowClassName} right-2 sm:right-4`}>
                    <ChevronRight size={24} />
                </button>
            )}

            {hasMany && (
                <p className="absolute bottom-4 left-1/2 -translate-x-1/2 font-mono text-xs text-text-secondary bg-surface/80 border border-border-muted rounded-full px-3 py-1 tabular-nums">
                    {index + 1} / {items.length}
                </p>
            )}
        </div>,
        document.body
    );
}
