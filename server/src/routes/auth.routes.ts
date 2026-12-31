import { Router } from "express";
import AuthController from "../controllers/AuthController";
import { authMiddleWare } from "../middlewares/authMiddleWare";
import userController from "../controllers/userController";

const router = Router();

router.post("/login", AuthController.loginUser);
router.post("/register", AuthController.registerUser);
router.get("/me/info", authMiddleWare, userController.getInfo);

export default router;