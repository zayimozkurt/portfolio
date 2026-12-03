export interface DecodedJwtPayload {
    userId: string;
    /** Absent on tokens issued before session versioning; treated as 0. */
    sessionVersion?: number;
    iat: number;
    exp: number;
}
