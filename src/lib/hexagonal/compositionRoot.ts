import authRouter from "./auth/infrastructure/http/express/ExpressAuthRouter";
import { checkSession } from "./auth/infrastructure/http/express/middleware/checkSession";
export { authRouter, checkSession };
