import type { Response } from "express";
import type { ApiResponse } from "../types";

const sendResponse = <T>(res: Response, res_data: ApiResponse<T>) => {
    const { statusCode, success, message, data, errors } = res_data;

    res.status(statusCode).json({
        success,
        message,
        ...(data !== undefined && { data }),
        ...(errors && errors.length > 0 && { errors }),
    });
};
export default sendResponse;
