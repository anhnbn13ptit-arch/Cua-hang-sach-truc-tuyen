import { Router } from "express";
import {
  register,
  login,
  getMe,
  updateProfile,
  changePassword,
  deleteAccount
} from "./auth.controller";
import { authenticate } from "../../middlewares/auth";

const router = Router();

router.post("/register", register);
router.post("/login", login);

router.get("/me", authenticate, getMe);
router.patch("/me", authenticate, updateProfile);
router.patch("/password", authenticate, changePassword);
router.delete("/me", authenticate, deleteAccount);

export default router;