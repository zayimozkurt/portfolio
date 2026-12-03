'use client';

import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { SectionHeader } from '@/components/resume/SectionHeader';
import { PASSWORD_MIN_LENGTH } from '@/constants/password-min-length.constant';
import { ButtonVariant } from '@/enums/button-variant.enum';
import { useCountdown } from '@/hooks/use-countdown';
import { UserSignInResponse } from '@/types/response/user/user-sign-in.response';
import { formatCountdown } from '@/utils/format-countdown.util';
import { KeyRound } from 'lucide-react';
import { FormEvent, useState } from 'react';

const EMPTY_FORM = { currentPassword: '', newPassword: '', confirmPassword: '' };

export function ChangePasswordForm() {
    const [form, setForm] = useState(EMPTY_FORM);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const { secondsLeft, start: startLockout } = useCountdown();

    const isLocked = secondsLeft > 0;

    function validate(): string | null {
        if (form.newPassword.length < PASSWORD_MIN_LENGTH)
            return `New password must be at least ${PASSWORD_MIN_LENGTH} characters.`;
        if (form.newPassword !== form.confirmPassword) return 'New passwords do not match.';
        if (form.newPassword === form.currentPassword) return 'New password must differ from the current one.';
        return null;
    }

    async function handleSubmit(event: FormEvent) {
        event.preventDefault();
        setSuccess(null);

        const validationError = validate();
        if (validationError) {
            setError(validationError);
            return;
        }

        setIsSaving(true);
        try {
            const response: UserSignInResponse = await (
                await fetch('/api/admin/password/change', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ currentPassword: form.currentPassword, newPassword: form.newPassword }),
                })
            ).json();

            if (response.isSuccess) {
                setForm(EMPTY_FORM);
                setError(null);
                setSuccess(response.message);
                return;
            }

            if (response.retryAfterSeconds) startLockout(response.retryAfterSeconds);
            setError(response.retryAfterSeconds ? null : response.message);
            setForm((previous) => ({ ...previous, currentPassword: '' }));
        } catch {
            setError('Could not reach the server. Try again.');
        } finally {
            setIsSaving(false);
        }
    }

    function field(name: keyof typeof EMPTY_FORM, label: string, autoComplete: string) {
        return (
            <label className="flex flex-col gap-1">
                <span className="text-sm font-medium text-text-secondary">{label}</span>
                <Input
                    type="password"
                    name={name}
                    autoComplete={autoComplete}
                    value={form[name]}
                    disabled={isSaving || isLocked}
                    onChange={(event) => {
                        const { value } = event.target;
                        setForm((previous) => ({ ...previous, [name]: value }));
                        setError(null);
                        setSuccess(null);
                    }}
                    className="py-2 disabled:opacity-50"
                />
            </label>
        );
    }

    return (
        <section className="flex flex-col gap-4">
            <SectionHeader
                title={
                    <>
                        <KeyRound size={20} />
                        <p>Password</p>
                    </>
                }
            />

            <form onSubmit={handleSubmit} className="flex flex-col gap-4 p-4 sm:p-5 bg-surface border border-border-muted rounded-lg">
                {field('currentPassword', 'Current password', 'current-password')}
                {field('newPassword', 'New password', 'new-password')}
                {field('confirmPassword', 'Confirm new password', 'new-password')}

                <p className="text-xs text-text-tertiary">
                    At least {PASSWORD_MIN_LENGTH} characters. Changing it signs out every other device.
                </p>

                {isLocked && (
                    <p role="alert" className="text-sm text-danger">
                        Too many wrong attempts. Try again in{' '}
                        <span className="font-mono font-semibold tabular-nums">{formatCountdown(secondsLeft)}</span>.
                    </p>
                )}
                {error && (
                    <p role="alert" className="text-sm text-danger whitespace-pre-line">
                        {error}
                    </p>
                )}
                {success && (
                    <p role="status" className="text-sm text-text-primary">
                        {success}
                    </p>
                )}

                <div className="flex justify-end">
                    <Button
                        type="submit"
                        variant={ButtonVariant.PRIMARY}
                        disabled={isSaving || isLocked || !form.currentPassword || !form.newPassword || !form.confirmPassword}
                    >
                        {isSaving ? 'Saving…' : 'Change password'}
                    </Button>
                </div>
            </form>
        </section>
    );
}
