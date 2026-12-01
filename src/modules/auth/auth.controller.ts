import type { Request, Response } from "express";
import { AuthService } from "./auth.service";
import sendResponse from "../../utils/sendResponse";

const createUser = async (req: Request, res: Response) => {
    try {
        const result = await AuthService.createUserIntoDB(req.body);
        return sendResponse(res, {statusCode: 201, success: true, message: "User registered successfully", data: result.rows[0]})
    } catch (error : any) {
        if (error.code === '23505' && error.constraint === 'users_email_key') 
            return sendResponse(res, {statusCode: 409, success: false, message: "Email already registered", error: error})
        else
            return sendResponse(res, {statusCode: 400, success: false, message: error?.message || "validation failure", error: error})
    }
}
const loginUser = async (req: Request, res: Response) => {
    try {
        const result = await AuthService.loginUserUsingDB(req.body);
        return sendResponse(res, {statusCode: 201, success: true, message: "Login successful", data: result})
    } catch (error : any) {
        return sendResponse(res, {statusCode: error?.cause?.statusCode || 400, success: false, message: error?.message || "Validation failure", error: error})
    }
}

export const AuthController = {
    createUser,
    loginUser
}