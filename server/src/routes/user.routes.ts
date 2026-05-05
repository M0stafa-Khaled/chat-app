import { Router } from "express";
import { userController } from "../controllers/user.controller";
import { authenticate } from "../middlewares/auth.middleware";
import { upload } from "../middlewares/upload.middleware";

const router = Router();
router.use(authenticate);

router.get("/search", userController.searchUsers);

// multipart/form-data with optional 'avatar' file
router.put("/profile", upload.single("avatar"), userController.updateProfile);

export default router;
