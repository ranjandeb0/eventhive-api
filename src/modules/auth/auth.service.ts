import pool from "../../config/db";
import config from "../../config/env";
import type { IUser } from "./auth.interface";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

const createUserIntoDB = async (payload: IUser) => {
    const hashedPassword = await bcrypt.hash(payload.password, 10);
    
    const result = await pool.query(`
        INSERT INTO users (name, email, password, role)
        VALUES ($1, $2, $3, COALESCE($4, 'attendee'))
        RETURNING *
    ;`, [payload.name, payload.email, hashedPassword, payload.role]);

    delete result.rows[0].password;
    return result;
}

const loginUserUsingDB = async (payload: {email: string, password: string}) => {
    const hashedPassword = await bcrypt.hash(payload.password, 10);
    
    const result = await pool.query(`
        SELECT id, name, email, role, password FROM USERS WHERE email = $1;
    ;`, [payload.email]);
    if(result.rowCount === 0)
        throw new Error("Invalid email or password", {cause: {statusCode: 401, field: 'email'}});

    const user = result.rows[0];
    const match = await bcrypt.compare(payload.password, user.password);

    if(!match)
        throw new Error("Invalid email or password", {cause: {statusCode: 401, field: 'password'}});
    
    const token = jwt.sign({ id: user.id, role: user.role }, config.jwt_secret, {expiresIn: config.jwt_expires_in});

    delete user.password;
    return {token, user};
}

export const AuthService = {
    createUserIntoDB,
    loginUserUsingDB,
}