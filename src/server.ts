import app from "./app";
import { initDB } from "./config/db";
import config from "./config/env";

await initDB();

app.listen(config.port, () => {
    console.log("Server initiated");
});
