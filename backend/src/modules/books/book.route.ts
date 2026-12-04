import { Router } from "express";

import {
  importGoogleBook,
  getAllBooks,
  getAdminBooks,
  getCategories,
  getBookByIdFromDB,
  createBook,
  updateBook,
  deleteBook
} from "./book.controller";
import {
  getBookReviews,
  createBookReview,
  updateBookReview,
  deleteBookReview
} from "../reviews/review.controller";
import { authenticate, authorize } from "../../middlewares/auth";

const router = Router();

router.get("/", getAllBooks);
router.get("/categories", getCategories);
router.get("/admin/all", authenticate, authorize("admin"), getAdminBooks);

router.post("/", authenticate, authorize("admin"), createBook);
router.post(
  "/import/google-books/:volumeId",
  authenticate,
  authorize("admin"),
  importGoogleBook
);

// Route đánh giá sách
router.get("/:id/reviews", getBookReviews);
router.post("/:id/reviews", authenticate, createBookReview);
router.put("/:id/reviews/:reviewId", authenticate, updateBookReview);
router.delete("/:id/reviews/:reviewId", authenticate, deleteBookReview);

// Route theo ID sách
router.get("/:id", getBookByIdFromDB);
router.patch("/:id", authenticate, authorize("admin"), updateBook);
router.delete("/:id", authenticate, authorize("admin"), deleteBook);

export default router;