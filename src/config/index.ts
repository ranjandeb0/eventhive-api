import { configDotenv } from "dotenv";
import path from "node:path";

configDotenv({path: path.resolve(".env")})

const config = {
    port: process.env.PORT
}
export default config;