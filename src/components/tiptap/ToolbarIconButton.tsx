'use client';

import type React from 'react';

/** Compact, icon-only editor tool. The label is kept for tooltips and screen readers. */
export function ToolbarIconButton({
    label,
    onClick,
    isActive = false,
    disabled = false,
    children,
}: {
    label: string;
    onClick: () => void;
    isActive?: boolean;
    disabled?: boolean;
    children: React.ReactNode;
}) {
    return (
        <button
            type="button"
            title={label}
            aria-label={label}
            aria-pressed={isActive}
            disabled={disabled}
            onClick={onClick}
            className={`shrink-0 h-9 min-w-9 px-2 inline-flex items-center justify-center gap-1 rounded-md border text-xs font-medium cursor-pointer duration-150
                disabled:opacity-40 disabled:cursor-not-allowed
                ${isActive
                    ? 'bg-surface-tertiary border-text-muted text-text-primary'
                    : 'bg-surface border-border-muted text-text-secondary hover:bg-surface-tertiary hover:text-text-primary'}`}
        >
            {children}
        </button>
    );
}
