'use client';

import { TextInputDialog } from '@/components/TextInputDialog';
import { SKILL_NAME_CHAR_LIMIT } from '@/constants/skill-name-char-limit.constant';
import { Skill } from '@/generated/client';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Pencil, X } from 'lucide-react';
import { useState } from 'react';

export function SortableSkillPill({
    skill,
    onDelete,
    onRename,
    isSaving,
    className
}: {
    skill: Skill;
    onDelete: (id: string, name: string) => void;
    onRename: (id: string, newName: string) => Promise<boolean>;
    isSaving: boolean;
    className?: string;
}) {
    const [isRenameDialogOpen, setIsRenameDialogOpen] = useState(false);

    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
        id: skill.id,
    });

    const style = {
        transform: CSS.Translate.toString(transform),
        transition,
        opacity: isDragging ? 0 : 1,
    };

    return (
        <div className='w-full min-w-0 flex justify-center'>
            <span
                ref={setNodeRef}
                style={style}
                className={`max-w-full sm:max-w-[220px] min-w-0 h-auto
                    px-2 py-1 sm:px-3 sm:py-1.5 bg-surface-tertiary text-text-secondary font-medium rounded-full border
                    text-xs ${skill.name.length > SKILL_NAME_CHAR_LIMIT / 2 ? '' : 'sm:text-sm'}
                    border-border-muted hover:bg-border-muted transition-colors flex items-center gap-0.5 sm:gap-1.5 select-none
                    ${className}
                `}
            >
                {isSaving ? (
                    <button
                        className="shrink-0 text-text-muted hover:text-text-tertiary transition-colors -ml-1"
                        aria-label={`Drag to reorder ${skill.name}`}
                        disabled={true}
                    >
                        <GripVertical size={14} className="text-text-muted" />
                    </button>
                ) : (
                    <button
                        {...attributes}
                        {...listeners}
                        className="shrink-0 cursor-grab active:cursor-grabbing text-text-muted hover:text-text-tertiary transition-colors -ml-1"
                        aria-label={`Drag to reorder ${skill.name}`}
                        style={{ touchAction: 'none' }}
                    >
                        <GripVertical size={14} className="text-text-primary" />
                    </button>
                )}

                <p className='min-w-0 sm:max-w-[175px] truncate' title={skill.name}>{skill.name}</p>

                <button
                    onClick={() => setIsRenameDialogOpen(true)}
                    disabled={isSaving}
                    aria-label={`Rename ${skill.name}`}
                    className="text-text-muted hover:text-text-primary transition-colors cursor-pointer shrink-0"
                >
                    <Pencil size={12} />
                </button>

                <button
                    onClick={() => onDelete(skill.id, skill.name)}
                    disabled={isSaving}
                    className="w-[18px] h-[18px] shrink-0 flex items-center justify-center rounded-full bg-danger/10 text-danger hover:bg-danger/20 transition-colors cursor-pointer ml-0.5 disabled:opacity-40 disabled:cursor-not-allowed"
                    aria-label={`Remove ${skill.name}`}
                >
                    <X size={11} />
                </button>
            </span>

            {isRenameDialogOpen && (
                <TextInputDialog
                    title="Rename skill"
                    label="Skill name"
                    initialValue={skill.name}
                    maxLength={SKILL_NAME_CHAR_LIMIT}
                    onConfirm={(newName) => onRename(skill.id, newName)}
                    onClose={() => setIsRenameDialogOpen(false)}
                />
            )}
        </div>
    );
}
