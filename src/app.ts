import express, { type Request, type Response } from "express"
import sendResponse from "./utils/sendResponse";

const app = express();
app.get("/", (req: Request, res: Response) => {
    sendResponse(res, {statusCode: 200, success: true, message: "home"})
})

export default app;