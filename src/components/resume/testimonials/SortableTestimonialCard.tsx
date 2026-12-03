'use client';

import { TestimonialCard } from '@/components/resume/testimonials/TestimonialCard';
import { Testimonial } from '@/generated/client';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';

export function SortableTestimonialCard({
    testimonial,
    onEdit,
    onDelete,
    isSaving,
}: {
    testimonial: Testimonial;
    onEdit: () => void;
    onDelete: () => void;
    isSaving: boolean;
}) {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: testimonial.id });

    return (
        <div
            ref={setNodeRef}
            style={{ transform: CSS.Translate.toString(transform), transition, opacity: isDragging ? 0 : 1 }}
            className="h-full"
        >
            <TestimonialCard
                testimonial={testimonial}
                onEdit={onEdit}
                onDelete={onDelete}
                isSaving={isSaving}
                dragHandle={
                    <button
                        type="button"
                        {...attributes}
                        {...listeners}
                        className="cursor-grab active:cursor-grabbing text-text-muted hover:text-text-tertiary transition-colors"
                        aria-label={`Drag to reorder testimonial from ${testimonial.fullName}`}
                        style={{ touchAction: 'none' }}
                    >
                        <GripVertical size={16} />
                    </button>
                }
            />
        </div>
    );
}
