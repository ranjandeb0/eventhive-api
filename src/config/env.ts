import { configDotenv } from "dotenv";
import path from "node:path";

configDotenv({path: path.resolve(".env")})

const config = {
    port: process.env.PORT,
    database_url: process.env.DATABASE_URL
}
export default config;