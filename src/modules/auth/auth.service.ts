import pool from "../../config/db";
import config from "../../config/env";
import type { IUser } from "./auth.interface";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { USER_ROLE, type JWTPayload } from "../../types/index";
import { AppError, type ApiErrorDetail } from "../../utils/AppError";

const createUserIntoDB = async (payload: IUser) => {
    const errors: ApiErrorDetail[] = [];

    if (!payload || typeof payload !== "object") {
        throw new AppError(400, "Validation Error", [{ message: "Request body is required" }]);
    }
    if (!payload.name || typeof payload.name !== "string" || !payload.name.trim()) {
        errors.push({ field: "name", message: "Name is required" });
    }
    if (!payload.email || typeof payload.email !== "string" || !payload.email.trim()) {
        errors.push({ field: "email", message: "Email is required" });
    }
    if (!payload.password || typeof payload.password !== "string" || payload.password.length === 0) {
        errors.push({ field: "password", message: "Password is required" });
    }
    if (payload.role !== undefined && payload.role !== USER_ROLE.attendee && payload.role !== USER_ROLE.organizer) {
        errors.push({ field: "role", message: "Role must be attendee or organizer" });
    }

    if (errors.length > 0) {
        throw new AppError(400, "Validation Error", errors);
    }

    const hashedPassword = await bcrypt.hash(payload.password, 10);

    const result = await pool.query(
        `
        INSERT INTO users (name, email, password, role)
        VALUES ($1, $2, $3, COALESCE($4, 'attendee'))
        RETURNING id, name, email, role, created_at, updated_at;
        `,
        [payload.name.trim(), payload.email.trim(), hashedPassword, payload.role ?? null]
    );

    return result.rows[0];
};

const loginUserUsingDB = async (payload: { email: string; password: string }) => {
    const errors: ApiErrorDetail[] = [];

    if (!payload || typeof payload !== "object") {
        throw new AppError(400, "Validation Error", [{ message: "Request body is required" }]);
    }
    if (!payload.email || typeof payload.email !== "string" || !payload.email.trim()) {
        errors.push({ field: "email", message: "Email is required" });
    }
    if (!payload.password || typeof payload.password !== "string") {
        errors.push({ field: "password", message: "Password is required" });
    }

    if (errors.length > 0) {
        throw new AppError(400, "Validation Error", errors);
    }

    const result = await pool.query(
        `SELECT id, name, email, role, password FROM users WHERE email = $1;`,
        [payload.email.trim()]
    );

    if (result.rowCount === 0) {
        throw new AppError(401, "Invalid email or password");
    }

    const user = result.rows[0];
    const match = await bcrypt.compare(payload.password, user.password);

    if (!match) {
        throw new AppError(401, "Invalid email or password");
    }

    const jwtpayload: JWTPayload = { id: user.id, role: user.role };
    const token = jwt.sign(jwtpayload, config.jwt_secret, { expiresIn: config.jwt_expires_in });

    return {
        token,
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
        },
    };
};

const authService = {
    createUserIntoDB,
    loginUserUsingDB,
};
export default authService;
