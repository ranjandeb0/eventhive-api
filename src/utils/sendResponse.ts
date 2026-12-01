import type { Response } from "express";
import type { ApiResponse } from "../types";

const sendResponse = <T>(res: Response, res_data : ApiResponse<T>) => {
    const {statusCode,success,message,data,error} = res_data;
    const errorHasEnumerableProps =
        error !== null &&
        typeof error === 'object' &&
        Object.keys(error).length > 0;

    res.status(statusCode).json({
        success,
        message,
        data,
        ...(errorHasEnumerableProps && { error })
    })
}
export default sendResponse;