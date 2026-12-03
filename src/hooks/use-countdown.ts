import { useCallback, useEffect, useState } from 'react';

/**
 * Seconds left until a deadline, ticking once a second. The deadline is kept as
 * an absolute time so a throttled background tab still shows the right value
 * when it wakes up.
 */
export function useCountdown(): { secondsLeft: number; start: (seconds: number) => void } {
    const [deadline, setDeadline] = useState<number | null>(null);
    const [now, setNow] = useState(() => Date.now());

    useEffect(() => {
        if (deadline === null) return;

        const interval = window.setInterval(() => {
            const current = Date.now();
            setNow(current);
            if (current >= deadline) {
                setDeadline(null);
                window.clearInterval(interval);
            }
        }, 1000);

        return () => window.clearInterval(interval);
    }, [deadline]);

    const start = useCallback((seconds: number) => {
        const current = Date.now();
        setNow(current);
        setDeadline(seconds > 0 ? current + seconds * 1000 : null);
    }, []);

    const secondsLeft = deadline === null ? 0 : Math.max(0, Math.ceil((deadline - now) / 1000));

    return { secondsLeft, start };
}
