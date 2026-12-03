'use client';

import { LogOut, Settings, ShieldUser } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

/**
 * Phone-width stand-in for the navbar's admin controls (badge, settings,
 * sign out), which would otherwise crowd out the page links. One button opens
 * a small menu with the same actions.
 */
export function AdminMobileMenu({ onSignOut }: { onSignOut: () => void }) {
    const [isOpen, setIsOpen] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const pathname = usePathname();

    // Close after navigating, and on any tap outside the menu.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    useEffect(() => setIsOpen(false), [pathname]);

    useEffect(() => {
        if (!isOpen) return;

        function onPointerDown(event: PointerEvent) {
            if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false);
        }
        function onKeyDown(event: KeyboardEvent) {
            if (event.key === 'Escape') setIsOpen(false);
        }

        document.addEventListener('pointerdown', onPointerDown);
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('pointerdown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [isOpen]);

    const itemClassName =
        'w-full flex items-center gap-2 px-3 py-2.5 text-sm text-left rounded-md hover:bg-surface-tertiary cursor-pointer';

    return (
        <div ref={rootRef} className="relative">
            <button
                type="button"
                onClick={() => setIsOpen((previous) => !previous)}
                aria-label="Admin menu"
                aria-haspopup="menu"
                aria-expanded={isOpen}
                className="w-[34px] h-[34px] flex items-center justify-center border border-danger text-danger rounded-lg cursor-pointer shrink-0"
            >
                <ShieldUser size={16} />
            </button>

            {isOpen && (
                <div
                    role="menu"
                    className="absolute right-0 top-[calc(100%+8px)] w-44 p-1 bg-surface border border-border-muted rounded-lg shadow-lg flex flex-col"
                >
                    <p className="px-3 pt-1.5 pb-1 font-mono text-[10px] font-semibold tracking-[0.14em] text-danger">ADMIN</p>
                    <Link role="menuitem" href="/settings" className={`${itemClassName} text-text-primary`}>
                        <Settings size={16} />
                        Settings
                    </Link>
                    <button
                        role="menuitem"
                        type="button"
                        onClick={() => {
                            setIsOpen(false);
                            onSignOut();
                        }}
                        className={`${itemClassName} text-danger`}
                    >
                        <LogOut size={16} />
                        Sign out
                    </button>
                </div>
            )}
        </div>
    );
}
