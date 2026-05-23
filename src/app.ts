import "dotenv/config";
import express from "express";
import cookieParser from "cookie-parser";

import router from "./routes";

const PORT = process.env.PORT || 3000;

const app = express();

app.use(cookieParser());
app.use(express.json());
app.use(router);
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
