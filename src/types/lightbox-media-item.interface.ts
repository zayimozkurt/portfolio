import { LightboxMediaKind } from '@/enums/lightbox-media-kind.enum';

export interface LightboxMediaItem {
    kind: LightboxMediaKind;
    src: string;
    alt?: string;
    /** Preview image for videos. */
    poster?: string;
}
