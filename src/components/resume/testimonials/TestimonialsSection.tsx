'use client';

import { Button } from '@/components/Button';
import { SectionHeader } from '@/components/resume/SectionHeader';
import { SortableTestimonialCard } from '@/components/resume/testimonials/SortableTestimonialCard';
import { TestimonialCard } from '@/components/resume/testimonials/TestimonialCard';
import { TestimonialForm } from '@/components/resume/testimonials/TestimonialForm';
import { TimelineSectionShell } from '@/components/resume/timeline/TimelineSectionShell';
import { ButtonVariant } from '@/enums/button-variant.enum';
import { Testimonial } from '@/generated/client';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { userActions } from '@/store/slices/user.slice';
import { ResponseBase } from '@/types/response/response-base';
import { CreateTestimonialResponse } from '@/types/response/testimonial/create-testimonial.response';
import { TestimonialFormData } from '@/types/testimonial-form-data.interface';
import {
    closestCenter,
    DndContext,
    DragEndEvent,
    DragOverlay,
    DragStartEvent,
    KeyboardSensor,
    PointerSensor,
    TouchSensor,
    useSensor,
    useSensors,
} from '@dnd-kit/core';
import { arrayMove, rectSortingStrategy, SortableContext, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { MessageSquareQuote } from 'lucide-react';
import { ChangeEvent, useEffect, useState } from 'react';

const EMPTY_FORM: TestimonialFormData = { fullName: '', email: '', role: '', company: '', quote: '', link: '' };

/** Which testimonial the form is for: a new one, an existing one, or none (form closed). */
type FormTarget = { kind: 'new' } | { kind: 'existing'; testimonial: Testimonial } | null;

/**
 * Like the other resume sections, it disappears entirely for visitors when
 * there is nothing in it; the admin always sees it so it can be filled in.
 */
export function TestimonialsSection({ id }: { id?: string }) {
    const dispatch = useAppDispatch();
    const testimonials = useAppSelector((state) => state.user.testimonials);
    const isAdmin = useAppSelector((state) => state.isAdmin);

    const [isEditMode, setIsEditMode] = useState(false);
    const [formTarget, setFormTarget] = useState<FormTarget>(null);
    const [form, setForm] = useState<TestimonialFormData>(EMPTY_FORM);
    const [photo, setPhoto] = useState<File | null>(null);
    const [isExistingPhotoRemoved, setIsExistingPhotoRemoved] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    // Local copy so a drag reorders instantly and can roll back if saving fails.
    const [ordered, setOrdered] = useState<Testimonial[]>(testimonials);
    const [activeDragId, setActiveDragId] = useState<string | null>(null);
    useEffect(() => setOrdered(testimonials), [testimonials]);

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
        useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
    );

    if (testimonials.length === 0 && !isAdmin) return null;

    function closeForm() {
        setFormTarget(null);
        setForm(EMPTY_FORM);
        setPhoto(null);
        setIsExistingPhotoRemoved(false);
    }

    function toggleEditMode() {
        closeForm();
        setIsEditMode((previous) => !previous);
    }

    function openNewForm() {
        closeForm();
        setFormTarget({ kind: 'new' });
    }

    function openEditForm(testimonial: Testimonial) {
        closeForm();
        setFormTarget({ kind: 'existing', testimonial });
        setForm({
            fullName: testimonial.fullName,
            email: testimonial.email,
            role: testimonial.role,
            company: testimonial.company ?? '',
            quote: testimonial.quote,
            link: testimonial.link ?? '',
        });
    }

    function handleFormChange(event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
        const { name, value } = event.currentTarget;
        setForm((previous) => ({ ...previous, [name]: value }));
    }

    function validateForm(): string | null {
        if (!form.fullName.trim() || !form.email.trim() || !form.role.trim() || !form.quote.trim())
            return 'Please fill in name, email, role and testimonial.';
        if (form.link.trim() && !/^https?:\/\//i.test(form.link.trim()))
            return 'Link must start with http:// or https://';
        return null;
    }

    async function request<T extends ResponseBase>(url: string, init: RequestInit): Promise<T> {
        return (await (await fetch(url, init)).json()) as T;
    }

    async function uploadPhoto(testimonialId: string, file: File): Promise<ResponseBase> {
        const formData = new FormData();
        formData.append('file', file);
        return request(`/api/admin/testimonial/image/upsert/${testimonialId}`, { method: 'POST', body: formData });
    }

    async function save() {
        if (!formTarget) return;

        const validationError = validateForm();
        if (validationError) {
            alert(validationError);
            return;
        }

        setIsSaving(true);
        try {
            const body = JSON.stringify(form);
            const headers = { 'Content-Type': 'application/json' };

            let testimonialId: string;
            if (formTarget.kind === 'new') {
                const response = await request<CreateTestimonialResponse>('/api/admin/testimonial/create', {
                    method: 'POST',
                    headers,
                    body,
                });
                if (!response.isSuccess || !response.id) {
                    alert(response.message);
                    return;
                }
                testimonialId = response.id;
            } else {
                testimonialId = formTarget.testimonial.id;
                const response = await request<ResponseBase>(`/api/admin/testimonial/update/${testimonialId}`, {
                    method: 'PATCH',
                    headers,
                    body,
                });
                if (!response.isSuccess) {
                    alert(response.message);
                    return;
                }
            }

            // The text is saved at this point; a failed photo step is reported but
            // does not undo it.
            if (photo) {
                const response = await uploadPhoto(testimonialId, photo);
                if (!response.isSuccess) alert(`Saved, but the photo failed: ${response.message}`);
            } else if (isExistingPhotoRemoved) {
                const response = await request<ResponseBase>(`/api/admin/testimonial/image/delete/${testimonialId}`, {
                    method: 'DELETE',
                });
                if (!response.isSuccess) alert(`Saved, but removing the photo failed: ${response.message}`);
            }

            await dispatch(userActions.refresh());
            closeForm();
        } finally {
            setIsSaving(false);
        }
    }

    async function deleteTestimonial(testimonial: Testimonial) {
        if (!confirm(`Delete the testimonial from ${testimonial.fullName}?`)) return;

        setIsSaving(true);
        try {
            const response = await request<ResponseBase>(`/api/admin/testimonial/delete/${testimonial.id}`, {
                method: 'DELETE',
            });
            if (response.isSuccess) await dispatch(userActions.refresh());
            else alert(response.message);
        } finally {
            setIsSaving(false);
        }
    }

    function handleDragStart(event: DragStartEvent) {
        setActiveDragId(String(event.active.id));
    }

    async function handleDragEnd(event: DragEndEvent) {
        setActiveDragId(null);
        const { active, over } = event;
        if (!over || active.id === over.id) return;

        const oldIndex = ordered.findIndex((t) => t.id === active.id);
        const newIndex = ordered.findIndex((t) => t.id === over.id);
        const previous = ordered;
        const reordered = arrayMove(ordered, oldIndex, newIndex);
        setOrdered(reordered);

        try {
            const response = await request<ResponseBase>('/api/admin/testimonial/reorder', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ orderedIds: reordered.map((t) => t.id) }),
            });
            if (!response.isSuccess) throw new Error(response.message);
            void dispatch(userActions.refresh());
        } catch (error) {
            setOrdered(previous);
            alert(error instanceof Error ? error.message : 'Reorder failed');
        }
    }

    const activeDragTestimonial = ordered.find((t) => t.id === activeDragId);

    const existingImageUrl =
        formTarget?.kind === 'existing' && !isExistingPhotoRemoved ? formTarget.testimonial.imageUrl : null;

    const testimonialForm = (saveLabel: string) => (
        <TestimonialForm
            form={form}
            onChange={handleFormChange}
            photo={photo}
            existingImageUrl={existingImageUrl}
            onPhotoChange={(file) => {
                setPhoto(file);
                if (file) setIsExistingPhotoRemoved(false);
            }}
            onRemovePhoto={() => {
                setPhoto(null);
                setIsExistingPhotoRemoved(true);
            }}
            onSave={save}
            onCancel={closeForm}
            saveLabel={saveLabel}
            isSaving={isSaving}
        />
    );

    return (
        <div id={id} className="relative w-[300px] sm:w-[700px] py-10 md:px-0">
            <div className="mb-8">
                <SectionHeader
                    title={
                        <>
                            <MessageSquareQuote size={20} />
                            <p>Testimonials</p>
                        </>
                    }
                />
            </div>

            <TimelineSectionShell isAdmin={isAdmin} isEditMode={isEditMode} onToggleEditMode={toggleEditMode}>
                {isEditMode && formTarget === null && (
                    <div className="mb-6">
                        <Button onClick={openNewForm} variant={ButtonVariant.PRIMARY}>
                            + Add Testimonial
                        </Button>
                    </div>
                )}

                {formTarget?.kind === 'new' && <div className="mb-6">{testimonialForm('Add')}</div>}

                {isAdmin && testimonials.length === 0 && formTarget === null && (
                    <p className="text-sm text-text-muted italic">
                        No testimonials yet. Visitors won&apos;t see this section until you add one.
                    </p>
                )}

                {isEditMode ? (
                    <DndContext
                        sensors={sensors}
                        collisionDetection={closestCenter}
                        onDragStart={handleDragStart}
                        onDragEnd={handleDragEnd}
                        onDragCancel={() => setActiveDragId(null)}
                    >
                        <SortableContext items={ordered.map((t) => t.id)} strategy={rectSortingStrategy}>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {ordered.map((testimonial) =>
                                    formTarget?.kind === 'existing' && formTarget.testimonial.id === testimonial.id ? (
                                        <div key={testimonial.id} className="sm:col-span-2">
                                            {testimonialForm('Save')}
                                        </div>
                                    ) : (
                                        <SortableTestimonialCard
                                            key={testimonial.id}
                                            testimonial={testimonial}
                                            onEdit={() => openEditForm(testimonial)}
                                            onDelete={() => deleteTestimonial(testimonial)}
                                            isSaving={isSaving}
                                        />
                                    )
                                )}
                            </div>
                        </SortableContext>

                        <DragOverlay>
                            {activeDragTestimonial ? (
                                <div className="shadow-lg rounded-lg cursor-grabbing">
                                    <TestimonialCard testimonial={activeDragTestimonial} />
                                </div>
                            ) : null}
                        </DragOverlay>
                    </DndContext>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {ordered.map((testimonial) => (
                            <TestimonialCard key={testimonial.id} testimonial={testimonial} />
                        ))}
                    </div>
                )}
            </TimelineSectionShell>
        </div>
    );
}
