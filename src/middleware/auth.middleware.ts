import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import config from "../config/env";
import sendResponse from "../utils/sendResponse";
import pool from "../config/db";
import type { JWTPayload, Role } from "../types";

const authMiddleware = (...roles : Role[]) => {
    return async (req: Request, res: Response, next: NextFunction) => {
        try {
            let token = req.headers.authorization
            if(!token){ 
                return sendResponse(res, {statusCode: 401, success: false, message: "Missing token"});
            }
            
            if(token.startsWith('Bearer ')) {
                token = token.split(' ')[1]
            }
            
            const decode = jwt.verify(token!, config.jwt_secret) as JWTPayload;
            const result = await pool.query(`
                SELECT role FROM users WHERE id = $1;
            ;`, [decode.id]);

            if(result.rowCount == 0 )
                return sendResponse(res, {statusCode: 404, success: true, message: "User not found", data: result.rows[0]});
            else if(!roles.includes(result.rows[0].role))
                return sendResponse(res, {statusCode: 403, success: true, message: "Caller is not an " + roles.join(' or '), data: result.rows[0]});
            
            decode.role = result.rows[0].role;
            req.user = decode;
            next();

        } catch (error : any) {
            if(error.name == "JsonWebTokenError")
            return sendResponse(res, {statusCode: 401, success: false, message: "Invalid token", error: error});
            else
            return sendResponse(res, {statusCode: 400, success: false, message: error?.message || "validation failure", error: error})
        }
    }
}
export default authMiddleware