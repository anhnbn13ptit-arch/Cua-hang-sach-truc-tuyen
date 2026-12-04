import { Router } from "express";

import {
  importGoogleBook,
  getAllBooks,
  getCategories,
  getBookByIdFromDB,
  updateBook,
  deleteBook
} from "./book.controller";
import { authenticate, authorize } from "../../middlewares/auth";

const router = Router();

// Ai cũng xem được
router.get("/", getAllBooks);

// Phải đặt trước "/:id", nếu không "categories" bị hiểu là một id
router.get("/categories", getCategories);

router.get("/:id", getBookByIdFromDB);

// Chỉ admin
router.post(
  "/import/google-books/:volumeId",
  authenticate,
  authorize("admin"),
  importGoogleBook
);

router.patch("/:id", authenticate, authorize("admin"), updateBook);

router.delete("/:id", authenticate, authorize("admin"), deleteBook);

export default router;