'use client';

import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { ButtonSize } from '@/enums/button-size.enum';
import { ButtonVariant } from '@/enums/button-variant.enum';
import { useCountdown } from '@/hooks/use-countdown';
import { useAppDispatch } from '@/store/hooks';
import { isAdminActions } from '@/store/slices/is-admin.slice';
import { UserSignInDto } from '@/types/dto/user/user-sign-in.dto';
import { SignInLockoutResponse } from '@/types/response/user/sign-in-lockout.response';
import { UserSignInResponse } from '@/types/response/user/user-sign-in.response';
import { formatCountdown } from '@/utils/format-countdown.util';
import { Lock } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { FormEvent, useEffect, useRef, useState } from 'react';

/**
 * Phone-style lock screen. The lockout itself is enforced on the server; this
 * page only mirrors it — a countdown while locked, input disabled until then.
 */
export default function Page() {
    const router = useRouter();
    const dispatch = useAppDispatch();
    const inputRef = useRef<HTMLInputElement>(null);

    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [shakeKey, setShakeKey] = useState(0);
    const { secondsLeft, start: startLockout } = useCountdown();

    const isLocked = secondsLeft > 0;

    useEffect(() => {
        void (async () => {
            try {
                const response: SignInLockoutResponse = await (await fetch('/api/admin/sign-in')).json();
                if (response.retryAfterSeconds) startLockout(response.retryAfterSeconds);
            } catch {
                // Not knowing about a lockout up front is harmless: the server still enforces it.
            }
        })();
    }, [startLockout]);

    // Hand focus back once the lock lifts, like the phone does.
    useEffect(() => {
        if (!isLocked) inputRef.current?.focus();
    }, [isLocked]);

    async function handleSubmit(event: FormEvent) {
        event.preventDefault();
        if (isLocked || isSubmitting || password.length === 0) return;

        setIsSubmitting(true);
        try {
            const userSignInDto: UserSignInDto = { password };
            const response: UserSignInResponse = await (
                await fetch('/api/admin/sign-in', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(userSignInDto),
                })
            ).json();

            if (response.isSuccess) {
                dispatch(isAdminActions.set(true));
                router.replace('/');
                return;
            }

            setPassword('');
            setShakeKey((key) => key + 1);
            setError(response.retryAfterSeconds ? null : response.message);
            if (response.retryAfterSeconds) startLockout(response.retryAfterSeconds);
        } catch {
            setError('Could not reach the server. Try again.');
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <div className="w-full min-h-full flex flex-col justify-center items-center px-4 py-16">
            <form onSubmit={handleSubmit} className="w-full max-w-[280px] flex flex-col items-center gap-4">
                <div
                    className={`w-12 h-12 rounded-full flex items-center justify-center border ${
                        isLocked ? 'border-danger text-danger' : 'border-border-muted text-text-secondary'
                    }`}
                >
                    <Lock size={20} />
                </div>

                <h1 className="font-bold text-xl">{isLocked ? 'Admin is locked' : 'Admin'}</h1>

                {isLocked ? (
                    <p className="text-sm text-text-secondary text-center" aria-live="polite">
                        Too many failed attempts.
                        <br />
                        Try again in <span className="font-mono font-semibold tabular-nums">{formatCountdown(secondsLeft)}</span>
                    </p>
                ) : (
                    <p className="text-sm text-text-tertiary text-center">Enter password to continue</p>
                )}

                <div key={shakeKey} className={`w-full ${shakeKey > 0 ? 'animate-shake' : ''}`}>
                    <Input
                        ref={inputRef}
                        type="password"
                        name="password"
                        placeholder={isLocked ? 'Locked' : 'Password'}
                        autoComplete="current-password"
                        value={password}
                        onChange={(event) => {
                            setPassword(event.target.value);
                            setError(null);
                        }}
                        disabled={isLocked || isSubmitting}
                        aria-invalid={error !== null}
                        className="py-2 text-center disabled:opacity-50 disabled:cursor-not-allowed"
                    />
                </div>

                {error && (
                    <p role="alert" className="text-sm text-danger text-center">
                        {error}
                    </p>
                )}

                <Button
                    type="submit"
                    variant={ButtonVariant.PRIMARY}
                    size={ButtonSize.SMALL}
                    disabled={isLocked || isSubmitting || password.length === 0}
                >
                    {isSubmitting ? 'Signing in…' : 'Sign In'}
                </Button>
            </form>
        </div>
    );
}
