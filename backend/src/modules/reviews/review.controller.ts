import { Request, Response } from "express";
import mongoose from "mongoose";
import Book from "../../models/book";
import Review from "../../models/review";

interface ReviewBody {
  rating?: number;
  comment?: string;
}

// Hàm dùng chung: tính lại điểm sao trung bình và tổng lượt đánh giá của 1 cuốn sách
const updateBookRatingStats = async (bookId: string): Promise<void> => {
  const stats = await Review.aggregate<{
    _id: mongoose.Types.ObjectId;
    avgRating: number;
    count: number;
  }>([
    // Trong aggregate phải tự ép kiểu sang ObjectId (Mongoose không tự ép như find)
    { $match: { book: new mongoose.Types.ObjectId(bookId) } },
    {
      $group: {
        _id: "$book",
        avgRating: { $avg: "$rating" },
        count: { $sum: 1 }
      }
    }
  ]);

  if (stats.length > 0) {
    // Làm tròn 1 chữ số thập phân (VD: 4.666 -> 4.7)
    const averageRating = Math.round(stats[0].avgRating * 10) / 10;
    await Book.findByIdAndUpdate(bookId, {
      averageRating,
      reviewCount: stats[0].count
    });
  } else {
    // Nếu không còn đánh giá nào thì reset về 0
    await Book.findByIdAndUpdate(bookId, {
      averageRating: 0,
      reviewCount: 0
    });
  }
};

// GET /api/v1/books/:id/reviews - Lấy danh sách đánh giá của 1 cuốn sách
export const getBookReviews = async (
  req: Request<{ id: string }>,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({
        success: false,
        message: "ID sách không hợp lệ"
      });
      return;
    }

    const reviews = await Review.find({ book: id })
      .populate("user", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: reviews
    });
  } catch (error: unknown) {
    res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : "Lỗi server"
    });
  }
};

// POST /api/v1/books/:id/reviews - Viết đánh giá mới (yêu cầu đăng nhập)
export const createBookReview = async (
  req: Request<{ id: string }, object, ReviewBody>,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { rating, comment } = req.body;

    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Vui lòng đăng nhập"
      });
      return;
    }

    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({
        success: false,
        message: "ID sách không hợp lệ"
      });
      return;
    }

    if (
      typeof rating !== "number" ||
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 5
    ) {
      res.status(400).json({
        success: false,
        message: "Số sao đánh giá phải là số nguyên từ 1 đến 5"
      });
      return;
    }

    if (typeof comment !== "string" || !comment.trim()) {
      res.status(400).json({
        success: false,
        message: "Nội dung đánh giá không được để trống"
      });
      return;
    }

    if (comment.trim().length > 1000) {
      res.status(400).json({
        success: false,
        message: "Nội dung đánh giá tối đa 1000 ký tự"
      });
      return;
    }

    const book = await Book.findById(id);
    if (!book) {
      res.status(404).json({
        success: false,
        message: "Không tìm thấy sách"
      });
      return;
    }

    const existingReview = await Review.findOne({
      book: id,
      user: req.user._id
    });

    if (existingReview) {
      res.status(409).json({
        success: false,
        message: "Bạn đã đánh giá cuốn sách này rồi"
      });
      return;
    }

    const review = await Review.create({
      book: id,
      user: req.user._id,
      rating,
      comment: comment.trim()
    });

    await updateBookRatingStats(id);

    const populatedReview = await review.populate("user", "name email");

    res.status(201).json({
      success: true,
      message: "Đánh giá sách thành công",
      data: populatedReview
    });
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: unknown }).code === 11000
    ) {
      res.status(409).json({
        success: false,
        message: "Bạn đã đánh giá cuốn sách này rồi"
      });
      return;
    }

    res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : "Lỗi server"
    });
  }
};

// PUT /api/v1/books/:id/reviews/:reviewId - Sửa đánh giá của chính mình
export const updateBookReview = async (
  req: Request<{ id: string; reviewId: string }, object, ReviewBody>,
  res: Response
): Promise<void> => {
  try {
    const { id, reviewId } = req.params;
    const { rating, comment } = req.body;

    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Vui lòng đăng nhập"
      });
      return;
    }

    if (!mongoose.isValidObjectId(id) || !mongoose.isValidObjectId(reviewId)) {
      res.status(400).json({
        success: false,
        message: "ID không hợp lệ"
      });
      return;
    }

    const review = await Review.findOne({ _id: reviewId, book: id });

    if (!review) {
      res.status(404).json({
        success: false,
        message: "Không tìm thấy đánh giá"
      });
      return;
    }

    // Chỉ chủ nhân đánh giá mới được sửa
    if (String(review.user) !== String(req.user._id)) {
      res.status(403).json({
        success: false,
        message: "Bạn không có quyền sửa đánh giá này"
      });
      return;
    }

    if (rating !== undefined) {
      if (
        typeof rating !== "number" ||
        !Number.isInteger(rating) ||
        rating < 1 ||
        rating > 5
      ) {
        res.status(400).json({
          success: false,
          message: "Số sao đánh giá phải là số nguyên từ 1 đến 5"
        });
        return;
      }
      review.rating = rating;
    }

    if (comment !== undefined) {
      if (typeof comment !== "string" || !comment.trim()) {
        res.status(400).json({
          success: false,
          message: "Nội dung đánh giá không được để trống"
        });
        return;
      }
      if (comment.trim().length > 1000) {
        res.status(400).json({
          success: false,
          message: "Nội dung đánh giá tối đa 1000 ký tự"
        });
        return;
      }
      review.comment = comment.trim();
    }

    await review.save();
    await updateBookRatingStats(id);

    const populatedReview = await review.populate("user", "name email");

    res.status(200).json({
      success: true,
      message: "Cập nhật đánh giá thành công",
      data: populatedReview
    });
  } catch (error: unknown) {
    res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : "Lỗi server"
    });
  }
};

// DELETE /api/v1/books/:id/reviews/:reviewId - Xóa đánh giá (chủ bình luận hoặc Admin)
export const deleteBookReview = async (
  req: Request<{ id: string; reviewId: string }>,
  res: Response
): Promise<void> => {
  try {
    const { id, reviewId } = req.params;

    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Vui lòng đăng nhập"
      });
      return;
    }

    if (!mongoose.isValidObjectId(id) || !mongoose.isValidObjectId(reviewId)) {
      res.status(400).json({
        success: false,
        message: "ID không hợp lệ"
      });
      return;
    }

    const review = await Review.findOne({ _id: reviewId, book: id });

    if (!review) {
      res.status(404).json({
        success: false,
        message: "Không tìm thấy đánh giá"
      });
      return;
    }

    const isOwner = String(review.user) === String(req.user._id);
    const isAdmin = req.user.role === "admin";

    if (!isOwner && !isAdmin) {
      res.status(403).json({
        success: false,
        message: "Bạn không có quyền xóa đánh giá này"
      });
      return;
    }

    await review.deleteOne();
    await updateBookRatingStats(id);

    res.status(200).json({
      success: true,
      message: "Xóa đánh giá thành công"
    });
  } catch (error: unknown) {
    res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : "Lỗi server"
    });
  }
};