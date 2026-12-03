'use client';

import { Button } from '@/components/Button';
import { TextInputDialog } from '@/components/TextInputDialog';
import { SKILL_NAME_CHAR_LIMIT } from '@/constants/skill-name-char-limit.constant';
import { ButtonVariant } from '@/enums/button-variant.enum';
import { useAppDispatch } from '@/store/hooks';
import { userActions } from '@/store/slices/user.slice';
import { ResponseBase } from '@/types/response/response-base';
import React from 'react';

/** "+ Add Skill" button that asks for the name in the same popup used for renaming. */
export function CreateSkillForm({
    isSaving,
    setIsSaving,
}: {
    isSaving: boolean;
    setIsSaving: React.Dispatch<React.SetStateAction<boolean>>;
}) {
    const dispatch = useAppDispatch();
    const [isDialogOpen, setIsDialogOpen] = React.useState(false);

    async function addSkill(name: string): Promise<boolean> {
        if (isSaving) return false;

        setIsSaving(true);
        try {
            const response: ResponseBase = await (
                await fetch('/api/admin/skill/create', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name }),
                })
            ).json();

            if (!response.isSuccess) {
                alert(response.message);
                return false;
            }

            await dispatch(userActions.refresh());
            return true;
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <div className="flex justify-start mb-6">
            <Button onClick={() => setIsDialogOpen(true)} variant={ButtonVariant.PRIMARY} disabled={isSaving}>
                + Add Skill
            </Button>

            {isDialogOpen && (
                <TextInputDialog
                    title="Add skill"
                    label="Skill name"
                    initialValue=""
                    placeholder="e.g. Project Management"
                    maxLength={SKILL_NAME_CHAR_LIMIT}
                    confirmLabel="Add"
                    onConfirm={addSkill}
                    onClose={() => setIsDialogOpen(false)}
                />
            )}
        </div>
    );
}
