import { Router } from "express";
import { searchGoogleBooks } from "./googleBooks.controller";
import { authenticate, authorize } from "../../middlewares/auth";

const router = Router();

// Chỉ admin được tìm sách trên Google Books (để nhập vào kho)
router.get("/search", authenticate, authorize("admin"), searchGoogleBooks);

export default router;