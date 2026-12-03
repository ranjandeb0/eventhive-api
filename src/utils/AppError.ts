export type ApiErrorDetail = {
    field?: string;
    message: string;
};

export class AppError extends Error {
    public statusCode: number;
    public errors?: ApiErrorDetail[];

    constructor(statusCode: number, message: string, errors?: ApiErrorDetail[]) {
        super(message);
        this.statusCode = statusCode;
        if (errors) {
            this.errors = errors;
        }
        Object.setPrototypeOf(this, AppError.prototype);
        Error.captureStackTrace(this, this.constructor);
    }
}
