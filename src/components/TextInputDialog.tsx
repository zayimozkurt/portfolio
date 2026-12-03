'use client';

import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { ButtonVariant } from '@/enums/button-variant.enum';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

/**
 * Small popup for editing one line of text, pre-filled with the current value.
 * Rendered into <body> so it is never clipped or offset by the element that
 * opened it (e.g. a draggable pill with a CSS transform).
 *
 * `onConfirm` resolves to whether the save worked; the dialog stays open on
 * failure so nothing typed is lost.
 */
export function TextInputDialog({
    title,
    label,
    initialValue,
    placeholder,
    maxLength,
    confirmLabel = 'Save',
    onConfirm,
    onClose,
}: {
    title: string;
    label?: string;
    initialValue: string;
    placeholder?: string;
    maxLength?: number;
    confirmLabel?: string;
    onConfirm: (value: string) => Promise<boolean>;
    onClose: () => void;
}) {
    const [value, setValue] = useState(initialValue);
    const [isSaving, setIsSaving] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    const trimmed = value.trim();
    const isUnchanged = trimmed === initialValue.trim();

    // Focus with the text selected, so typing replaces it and a tap places the caret.
    useEffect(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
    }, []);

    useEffect(() => {
        function onKeyDown(event: KeyboardEvent) {
            if (event.key === 'Escape' && !isSaving) onClose();
        }
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [isSaving, onClose]);

    async function handleSubmit(event: FormEvent) {
        event.preventDefault();
        if (!trimmed || isSaving) return;
        if (isUnchanged) {
            onClose();
            return;
        }

        setIsSaving(true);
        try {
            if (await onConfirm(trimmed)) onClose();
        } finally {
            setIsSaving(false);
        }
    }

    return createPortal(
        <div
            className="fixed inset-0 z-[60] flex items-start sm:items-center justify-center bg-black/40 backdrop-blur-sm px-4 pt-[20vh] sm:pt-0"
            onPointerDown={(event) => {
                if (event.target === event.currentTarget && !isSaving) onClose();
            }}
        >
            <form
                role="dialog"
                aria-modal="true"
                aria-label={title}
                onSubmit={handleSubmit}
                className="w-full max-w-[360px] flex flex-col gap-4 p-5 bg-surface border border-border-muted rounded-xl shadow-2xl"
            >
                <h2 className="font-semibold text-lg">{title}</h2>

                <label className="flex flex-col gap-1">
                    {label && <span className="text-sm font-medium text-text-secondary">{label}</span>}
                    <div className="relative">
                        <Input
                            ref={inputRef}
                            value={value}
                            onChange={(event) => setValue(event.target.value)}
                            placeholder={placeholder}
                            maxLength={maxLength}
                            disabled={isSaving}
                            enterKeyHint="done"
                            // 16px keeps iOS Safari from zooming in on focus.
                            className={`py-2 text-base ${maxLength ? 'pr-14' : ''}`}
                        />
                        {maxLength && (
                            <span
                                className={`absolute right-3 top-1/2 -translate-y-1/2 text-xs tabular-nums ${
                                    value.length >= maxLength ? 'text-danger' : 'text-text-muted'
                                }`}
                            >
                                {value.length}/{maxLength}
                            </span>
                        )}
                    </div>
                </label>

                <div className="flex gap-2 [&>button]:flex-1 sm:[&>button]:flex-none sm:justify-end">
                    <Button type="button" variant={ButtonVariant.SECONDARY} onClick={onClose} disabled={isSaving}>
                        Cancel
                    </Button>
                    <Button type="submit" variant={ButtonVariant.PRIMARY} disabled={!trimmed || isSaving}>
                        {isSaving ? 'Saving...' : confirmLabel}
                    </Button>
                </div>
            </form>
        </div>,
        document.body
    );
}
