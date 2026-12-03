'use client';

import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { TestimonialAvatar } from '@/components/resume/testimonials/TestimonialAvatar';
import { TextArea } from '@/components/TextArea';
import { TESTIMONIAL_QUOTE_CHAR_LIMIT, TESTIMONIAL_TEXT_FIELD_CHAR_LIMIT } from '@/constants/testimonial-limits.constant';
import { ButtonVariant } from '@/enums/button-variant.enum';
import { TestimonialFormData } from '@/types/testimonial-form-data.interface';
import { ChangeEvent, useEffect, useMemo } from 'react';

export function TestimonialForm({
    form,
    onChange,
    photo,
    existingImageUrl,
    onPhotoChange,
    onRemovePhoto,
    onSave,
    onCancel,
    saveLabel,
    isSaving,
}: {
    form: TestimonialFormData;
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
    /** Newly picked photo, not uploaded yet. */
    photo: File | null;
    /** The photo already saved, unless the user chose to remove it. */
    existingImageUrl: string | null;
    onPhotoChange: (file: File | null) => void;
    onRemovePhoto: () => void;
    onSave: () => void;
    onCancel: () => void;
    saveLabel: string;
    isSaving?: boolean;
}) {
    const previewUrl = useMemo(() => (photo ? URL.createObjectURL(photo) : null), [photo]);
    useEffect(() => () => {
        if (previewUrl) URL.revokeObjectURL(previewUrl);
    }, [previewUrl]);

    const shownImageUrl = previewUrl ?? existingImageUrl;

    function textField(name: keyof TestimonialFormData, label: string, placeholder: string, type = 'text') {
        return (
            <div className="space-y-1">
                <label htmlFor={`testimonial-${name}`} className="text-sm font-medium text-text-secondary">
                    {label}
                </label>
                <Input
                    id={`testimonial-${name}`}
                    name={name}
                    type={type}
                    value={form[name]}
                    onChange={onChange}
                    placeholder={placeholder}
                    maxLength={TESTIMONIAL_TEXT_FIELD_CHAR_LIMIT}
                />
            </div>
        );
    }

    return (
        <div className="w-full flex flex-col gap-4 p-4 sm:p-5 bg-surface border border-border-muted rounded-lg shadow-sm">
            <div className="flex items-center gap-3 flex-wrap">
                <TestimonialAvatar fullName={form.fullName} imageUrl={shownImageUrl} size={56} />

                <label
                    className={`cursor-pointer px-3 py-1 text-sm border border-border-muted rounded-[10px] hover:border-text-muted duration-150 ${
                        isSaving ? 'opacity-50 pointer-events-none' : ''
                    }`}
                >
                    {shownImageUrl ? 'Change photo' : 'Add photo'}
                    <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(event) => {
                            const file = event.currentTarget.files?.[0] ?? null;
                            if (file && !file.type.startsWith('image/')) {
                                alert('Photo must be an image');
                                return;
                            }
                            onPhotoChange(file);
                            event.currentTarget.value = '';
                        }}
                    />
                </label>

                {shownImageUrl && (
                    <Button variant={ButtonVariant.DESTRUCTIVE_OUTLINE} onClick={onRemovePhoto} disabled={isSaving}>
                        Remove
                    </Button>
                )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {textField('fullName', 'Name *', 'e.g. Jane Doe')}
                {textField('email', 'Email *', 'e.g. jane@company.com', 'email')}
                {textField('role', 'Role / title *', 'e.g. Engineering Manager')}
                {textField('company', 'Company', 'e.g. Acme Inc.')}
            </div>

            {textField('link', 'Link', 'e.g. https://linkedin.com/in/…', 'url')}

            <div className="space-y-1">
                <label htmlFor="testimonial-quote" className="text-sm font-medium text-text-secondary">
                    Testimonial *
                </label>
                <div className="relative">
                    <TextArea
                        id="testimonial-quote"
                        name="quote"
                        value={form.quote}
                        onChange={onChange}
                        placeholder="What they said about you…"
                        rows={5}
                        maxLength={TESTIMONIAL_QUOTE_CHAR_LIMIT}
                        className="pr-14"
                    />
                    <p
                        className={`text-xs absolute bottom-2 right-2 ${
                            form.quote.length >= TESTIMONIAL_QUOTE_CHAR_LIMIT ? 'text-danger' : 'text-text-muted'
                        }`}
                    >
                        {form.quote.length}/{TESTIMONIAL_QUOTE_CHAR_LIMIT}
                    </p>
                </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 [&>button]:w-full sm:[&>button]:w-auto">
                <Button onClick={onCancel} variant={ButtonVariant.SECONDARY} disabled={isSaving}>
                    Cancel
                </Button>
                <Button onClick={onSave} variant={ButtonVariant.PRIMARY} disabled={isSaving}>
                    {isSaving ? 'Saving...' : saveLabel}
                </Button>
            </div>
        </div>
    );
}
