import { configDotenv } from "dotenv";
import path from "node:path";
import type { StringValue } from 'ms';

configDotenv({path: path.resolve(".env")})

const config = {
    port: Number(process.env.PORT),
    database_url: process.env.DATABASE_URL as string,
    jwt_secret: process.env.JWT_SECRET as string,
    jwt_expires_in: process.env.JWT_EXPIRES_IN as StringValue 
}
export default config;