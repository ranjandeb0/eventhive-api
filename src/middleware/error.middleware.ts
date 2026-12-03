import type { NextFunction, Request, Response } from "express";
import sendResponse from "../utils/sendResponse";
import { AppError } from "../utils/AppError";

const globalErrorHandler = (err: any, req: Request, res: Response, next: NextFunction) => {
    if (err instanceof AppError) {
        return sendResponse(res, {
            statusCode: err.statusCode,
            success: false,
            message: err.message,
            ...(err.errors && { errors: err.errors }),
        });
    }

    if (err?.name === "JsonWebTokenError" || err?.name === "TokenExpiredError" || err?.name === "NotBeforeError") {
        return sendResponse(res, {
            statusCode: 401,
            success: false,
            message: err.name === "TokenExpiredError" ? "Token expired" : "Invalid token",
        });
    }

    if (err?.code === "23505") {
        const message = err.constraint === "users_email_key" ? "Email already registered" : "Duplicate value violates unique constraint";
        return sendResponse(res, { statusCode: 409, success: false, message });
    }

    if (err?.code === "23514") {
        const message =
            err.constraint === "valid_available_counts"
                ? "The new total is lower than the tickets already sold"
                : "Database constraint validation failed";
        return sendResponse(res, { statusCode: 400, success: false, message });
    }

    if (err?.code === "23502" || err?.code === "22P02" || err?.code === "22007" || err?.code === "22008") {
        return sendResponse(res, { statusCode: 400, success: false, message: "Invalid input data" });
    }

    if (err?.type === "entity.parse.failed") {
        return sendResponse(res, { statusCode: 400, success: false, message: "Invalid JSON payload" });
    }

    console.error(err);
    return sendResponse(res, {
        statusCode: 500,
        success: false,
        message: "Internal Server Error",
    });
};

export default globalErrorHandler;
