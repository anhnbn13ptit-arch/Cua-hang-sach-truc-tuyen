import { Router } from "express";
import { searchGoogleBooks } from "./googleBooks.controller";
import { authenticate, authorize } from "../../middlewares/auth";

const router = Router();

router.get("/search", authenticate, authorize("admin"), searchGoogleBooks);

export default router;
