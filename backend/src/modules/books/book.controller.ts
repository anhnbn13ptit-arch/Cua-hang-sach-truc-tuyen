import { Request, Response } from "express";
import mongoose from "mongoose";
import Book from "../../models/book";
import { getBookById } from "../googleBooks/googleBooks.service";
import { buildSearchConditions } from "../../utils/search";

interface ImportBookBody {
  price: number;
  discountPrice?: number;
  stock: number;
}

export const importGoogleBook = async (
  req: Request<{ volumeId: string }, object, ImportBookBody>,
  res: Response
): Promise<void> => {
  try {
    const { volumeId } = req.params;
    const { price, discountPrice, stock } = req.body;

    // Validate dữ liệu đầu vào
    if (
      typeof price !== "number" ||
      !Number.isFinite(price) ||
      price < 0 ||
      typeof stock !== "number" ||
      !Number.isInteger(stock) ||
      stock < 0
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid price or stock"
      });
      return;
    }

    if (
      discountPrice !== undefined &&
      (
        typeof discountPrice !== "number" ||
        !Number.isFinite(discountPrice) ||
        discountPrice < 0 ||
        discountPrice > price
      )
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid discount price"
      });
      return;
    }

    // Kiểm tra sách đã tồn tại chưa
    const existingBook = await Book.findOne({
      googleBooksId: volumeId
    });

    if (existingBook) {
      res.status(409).json({
        success: false,
        message: "This book has already been imported"
      });
      return;
    }

    // Lấy thông tin sách từ Google Books
    const googleBook = await getBookById(volumeId);

    const newBook = await Book.create({
      ...googleBook,
      price,
      discountPrice,
      stock
    });

    res.status(201).json({
      success: true,
      message: "Book imported successfully",
      data: newBook
    });
  } catch (error: unknown) {
    if (
      error instanceof mongoose.Error ||
      (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === 11000
      )
    ) {
      res.status(409).json({
        success: false,
        message: "This book already exists"
      });
      return;
    }

    const message = error instanceof Error
      ? error.message
      : "Internal server error";

    const status = message.includes("not found") ? 404 : 500;

    res.status(status).json({
      success: false,
      message
    });
  }
};

const SORT_OPTIONS: Record<string, Record<string, 1 | -1>> = {
  newest: { createdAt: -1 },
  bestselling: { soldCount: -1, createdAt: -1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 }
};

// Chỉ nhận chuỗi (bỏ qua mảng/object do query string tạo ra) và cắt độ dài
const readString = (value: unknown, maxLength: number): string | undefined => {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim().slice(0, maxLength);
  return trimmed || undefined;
};

// Lấy danh sách sách: tìm kiếm, lọc, sắp xếp, phân trang
// GET /books?search=&category=&featured=true&sort=newest|bestselling|price_asc|price_desc&page=&limit=
export const getAllBooks = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(
      Math.max(Number(req.query.limit) || 10, 1),
      100
    );

    const skip = (page - 1) * limit;

    const search = readString(req.query.search, 100);
    const category = readString(req.query.category, 100);
    const sortKey = readString(req.query.sort, 20) ?? "newest";

    const sort = Object.prototype.hasOwnProperty.call(SORT_OPTIONS, sortKey)
      ? SORT_OPTIONS[sortKey]
      : SORT_OPTIONS.newest;

    // Khách chỉ thấy sách đang bán
    const filter: Record<string, unknown> = { status: "active" };

    if (category) {
      filter.categories = category;
    }

    if (req.query.featured === "true") {
      filter.featured = true;
    }

    if (search) {
      const conditions = buildSearchConditions(search);
      if (conditions.length > 0) {
        filter.$and = conditions;
      }
    }

    const [books, total] = await Promise.all([
      Book.find(filter)
        // _id để thứ tự ổn định khi nhiều sách cùng giá trị sắp xếp
        .sort({ ...sort, _id: -1 })
        .skip(skip)
        .limit(limit),
      Book.countDocuments(filter)
    ]);

    res.status(200).json({
      success: true,
      data: books,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error: unknown) {
    res.status(500).json({
      success: false,
      message: error instanceof Error
        ? error.message
        : "Internal server error"
    });
  }
};

// Danh sách thể loại đang có (để làm bộ lọc), nhiều sách nhất đứng đầu
export const getCategories = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);

    const categories = await Book.aggregate<{ _id: string; count: number }>([
      { $match: { status: "active" } },
      { $unwind: "$categories" },
      { $match: { categories: { $ne: "" } } },
      { $group: { _id: "$categories", count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } },
      { $limit: limit }
    ]);

    res.status(200).json({
      success: true,
      data: categories.map((c) => ({ name: c._id, count: c.count }))
    });
  } catch (error: unknown) {
    res.status(500).json({
      success: false,
      message: error instanceof Error
        ? error.message
        : "Internal server error"
    });
  }
};

// Lấy chi tiết một cuốn sách
export const getBookByIdFromDB = async (
  req: Request<{ id: string }>,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid book ID"
      });
      return;
    }

    const book = await Book.findById(id);

    if (!book) {
      res.status(404).json({
        success: false,
        message: "Book not found"
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: book
    });
  } catch (error: unknown) {
    res.status(500).json({
      success: false,
      message: error instanceof Error
        ? error.message
        : "Internal server error"
    });
  }
};

// Cập nhật thông tin sách
export const updateBook = async (
  req: Request<{ id: string }>,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid book ID"
      });
      return;
    }

    const allowedFields = [
      "title",
      "authors",
      "publisher",
      "description",
      "price",
      "discountPrice",
      "stock",
      "category",
      "status",
      "featured"
    ];

    const updates: Record<string, unknown> = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      res.status(400).json({
        success: false,
        message: "No valid fields to update"
      });
      return;
    }

    if (
      updates.price !== undefined &&
      (
        typeof updates.price !== "number" ||
        !Number.isFinite(updates.price) ||
        updates.price < 0
      )
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid price"
      });
      return;
    }

    if (
      updates.stock !== undefined &&
      (
        typeof updates.stock !== "number" ||
        !Number.isInteger(updates.stock) ||
        updates.stock < 0
      )
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid stock"
      });
      return;
    }

    const book = await Book.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!book) {
      res.status(404).json({
        success: false,
        message: "Book not found"
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Book updated successfully",
      data: book
    });
  } catch (error: unknown) {
    res.status(500).json({
      success: false,
      message: error instanceof Error
        ? error.message
        : "Internal server error"
    });
  }
};

// Xóa sách
export const deleteBook = async (
  req: Request<{ id: string }>,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid book ID"
      });
      return;
    }

    const book = await Book.findByIdAndDelete(id);

    if (!book) {
      res.status(404).json({
        success: false,
        message: "Book not found"
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Book deleted successfully"
    });
  } catch (error: unknown) {
    res.status(500).json({
      success: false,
      message: error instanceof Error
        ? error.message
        : "Internal server error"
    });
  }
};