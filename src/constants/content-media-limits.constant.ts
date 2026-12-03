/**
 * Upper bound for a single uploaded video. Matches the `fileSizeLimit` set on the
 * content buckets in Supabase (50 MB, which Supabase counts in decimal bytes) —
 * checking it here too lets the editor fail fast instead of after a long upload.
 */
export const MAX_CONTENT_VIDEO_BYTES = 50_000_000;
