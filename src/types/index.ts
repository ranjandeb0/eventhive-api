import type { ApiErrorDetail } from "../utils/AppError";

export type ApiResponse<T> = {
    statusCode: number;
    success: boolean;
    message: string;
    data?: T;
    errors?: ApiErrorDetail[];
};
export type Role = "attendee" | "organizer";
export const USER_ROLE = {
    attendee: "attendee",
    organizer: "organizer",
    get all() {
        return [this.attendee, this.organizer];
    }
} as const;
export type JWTPayload = {
    id: number;
    role: Role;
};
