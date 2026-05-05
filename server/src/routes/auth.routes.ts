import { Router } from "express";
import { authController } from "../controllers";
import { authenticate } from "../middlewares/auth.middleware";

const router = Router();

router.post("/register", authController.signup);
router.post("/login", authController.login);
router.post("/logout", authenticate, authController.logout);
router.post("/check-auth", authenticate, authController.checkAuth);

export default router;
