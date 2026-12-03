/**
 * The portfolio-item and skill buckets keep their historical "-images" names but
 * hold both images and videos, in separate `images/` and `videos/` sub-folders.
 */
export enum SupabaseBucketName {
    USER_IMAGES = 'user-images',
    CV = 'cv',
    PORTFOLIO_ITEM_IMAGES = 'portfolio-item-images',
    SKILL_IMAGES = 'skill-images',
    TESTIMONIAL_IMAGES = 'testimonial-images',
}
