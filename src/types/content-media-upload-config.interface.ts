/** Where (and for which entity) the content editor uploads embedded media. */
export interface ContentMediaUploadConfig {
    entityId: string;
    /** Form field name the image upload route reads the entity id from. */
    entityIdField: string;
    imageUploadUrl: string;
    videoUploadUrlEndpoint: string;
}
