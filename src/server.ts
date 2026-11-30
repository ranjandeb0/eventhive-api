import app from "./app";
import { initDB } from "./config/db";
import config from "./config/env";

initDB();

app.listen(config.port, () => {
    console.log("Server initiated")
})