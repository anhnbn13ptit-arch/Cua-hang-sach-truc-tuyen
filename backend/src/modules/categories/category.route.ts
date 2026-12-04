import { Router } from "express";
import {
  getAllCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory
} from "./category.controller";
import { authenticate, authorize } from "../../middlewares/auth";

const router = Router();

// Ai cũng xem được danh mục
router.get("/", getAllCategories);
router.get("/:id", getCategoryById);

// Chỉ Admin mới được thêm, sửa, xóa danh mục
router.post("/", authenticate, authorize("admin"), createCategory);
router.put("/:id", authenticate, authorize("admin"), updateCategory);
router.delete("/:id", authenticate, authorize("admin"), deleteCategory);

export default router;