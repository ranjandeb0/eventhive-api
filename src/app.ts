import express, { type Request, type Response } from "express"
import sendResponse from "./utils/sendResponse";
import { AuthRoute } from "./modules/auth/auth.route";

const app = express();
app.use(express.json())
app.use(express.urlencoded({extended: true}))
app.use("/api/v1/auth/", AuthRoute);

app.get("/", (req: Request, res: Response) => {
    sendResponse(res, {statusCode: 200, success: true, message: "home"})
})
export default app;