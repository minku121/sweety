import { Router } from "express";
import AuthController from "../controllers/AuthController";
const router = Router();

router.post("/login", AuthController.loginUser);
router.post("/register", AuthController.registerUser);

export default router ;