'use client';

import { getInitials } from '@/utils/get-initials.util';
import Image from 'next/image';

export function TestimonialAvatar({ fullName, imageUrl, size = 44 }: { fullName: string; imageUrl?: string | null; size?: number }) {
    return imageUrl ? (
        <Image
            src={imageUrl}
            alt={fullName}
            width={size}
            height={size}
            className="rounded-full object-cover shrink-0 border border-border-muted"
            style={{ width: size, height: size }}
            data-lightbox-ignore=""
        />
    ) : (
        <span
            aria-hidden
            className="rounded-full shrink-0 flex items-center justify-center bg-surface-tertiary border border-border-muted text-text-secondary font-mono text-xs font-semibold"
            style={{ width: size, height: size }}
        >
            {getInitials(fullName) || '?'}
        </span>
    );
}
