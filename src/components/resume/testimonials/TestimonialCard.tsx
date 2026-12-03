'use client';

import { Button } from '@/components/Button';
import { TestimonialAvatar } from '@/components/resume/testimonials/TestimonialAvatar';
import { ButtonVariant } from '@/enums/button-variant.enum';
import { Testimonial } from '@/generated/client';
import { ExternalLink, Mail, Pencil, Quote } from 'lucide-react';
import type React from 'react';

export function TestimonialCard({
    testimonial,
    onEdit,
    onDelete,
    isSaving,
    dragHandle,
}: {
    testimonial: Testimonial;
    /** Edit controls are shown only when these are given (i.e. in edit mode). */
    onEdit?: () => void;
    onDelete?: () => void;
    isSaving?: boolean;
    dragHandle?: React.ReactNode;
}) {
    const subtitle = [testimonial.role, testimonial.company].filter(Boolean).join(' · ');
    const isEditable = !!(onEdit || onDelete || dragHandle);

    return (
        <figure className="relative h-full flex flex-col gap-4 p-5 bg-surface border border-border-muted rounded-lg shadow-sm">
            <div className="flex items-start justify-between gap-2">
                <Quote size={22} className="text-text-muted shrink-0" aria-hidden />

                {isEditable && (
                    <div className="flex items-center gap-2">
                        {dragHandle}
                        {onEdit && (
                            <button
                                type="button"
                                onClick={onEdit}
                                disabled={isSaving}
                                aria-label={`Edit testimonial from ${testimonial.fullName}`}
                                className="text-text-muted hover:text-text-primary duration-300 cursor-pointer disabled:opacity-40"
                            >
                                <Pencil size={16} />
                            </button>
                        )}
                        {onDelete && <Button onClick={onDelete} variant={ButtonVariant.TRASH} disabled={isSaving} />}
                    </div>
                )}
            </div>

            <blockquote className="text-sm leading-relaxed text-text-primary whitespace-pre-wrap break-words">
                {testimonial.quote}
            </blockquote>

            <figcaption className="mt-auto flex items-center gap-3 min-w-0">
                <TestimonialAvatar fullName={testimonial.fullName} imageUrl={testimonial.imageUrl} />

                <div className="min-w-0 flex flex-col">
                    {testimonial.link ? (
                        <a
                            href={testimonial.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold text-sm text-text-primary hover:underline inline-flex items-center gap-1 min-w-0"
                        >
                            <span className="truncate">{testimonial.fullName}</span>
                            <ExternalLink size={12} className="shrink-0 text-text-muted" aria-hidden />
                        </a>
                    ) : (
                        <span className="font-semibold text-sm text-text-primary truncate">{testimonial.fullName}</span>
                    )}

                    <span className="text-xs text-text-tertiary truncate">{subtitle}</span>

                    <a
                        href={`mailto:${testimonial.email}`}
                        className="text-xs text-text-muted hover:text-text-secondary inline-flex items-center gap-1 min-w-0"
                    >
                        <Mail size={12} className="shrink-0" aria-hidden />
                        <span className="truncate">{testimonial.email}</span>
                    </a>
                </div>
            </figcaption>
        </figure>
    );
}
