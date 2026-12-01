export type ApiResponse<T> = {
    statusCode: number,
    success: Boolean,
    message: string,
    data?: any,
    error?: any,
};
export type Role = "attendee" | "organizer"
export const USER_ROLE = {
    attendee: "attendee",
    organizer: "organizer",
    get all(){
        return [this.attendee, this.organizer]
    }
} as const;
export type JWTPayload = {
    id: number,
    role: "attendee" | "organizer"
};