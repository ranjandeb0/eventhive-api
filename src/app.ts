import express, { type Request, type Response } from "express"
import sendResponse from "./utils/sendResponse";
import { authRoute } from "./modules/auth/auth.route";
import { eventRoute } from "./modules/event/event.route";

const app = express();
app.use(express.json())
app.use(express.urlencoded({extended: true}))
app.use("/api/v1/auth/", authRoute);
app.use("/api/v1/events/", eventRoute);

app.get("/", (req: Request, res: Response) => {
    sendResponse(res, {statusCode: 200, success: true, message: "home"})
})
export default app;