import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import config from "../config/env";
import pool from "../config/db";
import type { JWTPayload, Role } from "../types";
import { AppError } from "../utils/AppError";

const authMiddleware = (...roles: Role[]) => {
    return async (req: Request, res: Response, next: NextFunction) => {
        try {
            let token = req.headers.authorization;
            if (!token) {
                throw new AppError(401, "Missing token");
            }

            if (token.startsWith("Bearer ")) {
                token = token.slice(7).trim();
            } else {
                token = token.trim();
            }

            if (!token) {
                throw new AppError(401, "Missing token");
            }

            const decode = jwt.verify(token, config.jwt_secret) as JWTPayload;
            const result = await pool.query(
                `SELECT role FROM users WHERE id = $1;`,
                [decode.id]
            );

            if (result.rowCount === 0) {
                throw new AppError(404, "User not found");
            }

            const userRole = result.rows[0].role as Role;
            if (roles.length > 0 && !roles.includes(userRole)) {
                throw new AppError(403, "Caller is not an " + roles.join(" or "));
            }

            req.user = { id: decode.id, role: userRole };
            next();
        } catch (error) {
            next(error);
        }
    };
};

export default authMiddleware;
