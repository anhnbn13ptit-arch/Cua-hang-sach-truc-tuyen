import { Request, Response } from "express";
import mongoose from "mongoose";
import Book from "../../models/book";
import Category from "../../models/category";
import Review from "../../models/review";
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
      const catDoc = await Category.findOne({ name: category })
        .select("_id")
        .lean();
      if (catDoc) {
        filter.$or = [{ category: catDoc._id }, { categories: category }];
      } else {
        filter.categories = category;
      }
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

    const [adminCategories, bookCategories] = await Promise.all([
      Category.find().sort({ createdAt: -1 }).lean(),
      Book.aggregate<{ _id: string; count: number }>([
        { $match: { status: "active" } },
        { $unwind: "$categories" },
        { $match: { categories: { $ne: "" } } },
        { $group: { _id: "$categories", count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } },
        { $limit: limit }
      ])
    ]);

    const countMap = new Map(bookCategories.map((c) => [c._id, c.count]));
    const result: { name: string; count: number }[] = [];
    const seen = new Set<string>();

    // ưu tiên hiện hết danh mục admin tạo lên đầu
    for (const cat of adminCategories) {
      seen.add(cat.name);
      result.push({
        name: cat.name,
        count: countMap.get(cat.name) ?? 0
      });
    }

    // ghép thêm danh mục từ Google Books nếu chưa đủ limit
    for (const c of bookCategories) {
      if (result.length >= limit) break;
      if (!seen.has(c._id)) {
        seen.add(c._id);
        result.push({ name: c._id, count: c.count });
      }
    }

    res.status(200).json({
      success: true,
      data: result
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

    const book = await Book.findById(id).populate("category", "name slug");;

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
      "publishedDate",
      "description",
      "isbn",
      "pageCount",
      "language",
      "thumbnail",
      "categories",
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

    await Review.deleteMany({ book: id });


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

interface CreateBookBody {
  title?: string;
  authors?: string[];
  publisher?: string;
  publishedDate?: string;
  description?: string;
  isbn?: string;
  pageCount?: number;
  language?: string;
  thumbnail?: string;
  categories?: string[];
  category?: string | null;
  price?: number;
  discountPrice?: number;
  stock?: number;
  status?: "active" | "inactive";
  featured?: boolean;
}

// POST /api/v1/books - Admin tự thêm sách thủ công
export const createBook = async (
  req: Request<object, object, CreateBookBody>,
  res: Response
): Promise<void> => {
  try {
    const {
      title,
      authors,
      publisher,
      publishedDate,
      description,
      isbn,
      pageCount,
      language,
      thumbnail,
      categories,
      category,
      price,
      discountPrice,
      stock,
      status,
      featured
    } = req.body;

    if (typeof title !== "string" || !title.trim()) {
      res.status(400).json({
        success: false,
        message: "Tên sách không được để trống"
      });
      return;
    }

    if (typeof price !== "number" || !Number.isFinite(price) || price < 0) {
      res.status(400).json({
        success: false,
        message: "Giá sách không hợp lệ"
      });
      return;
    }

    if (
      discountPrice !== undefined &&
      (typeof discountPrice !== "number" ||
        !Number.isFinite(discountPrice) ||
        discountPrice < 0 ||
        discountPrice > price)
    ) {
      res.status(400).json({
        success: false,
        message: "Giá khuyến mãi phải lớn hơn 0 và không lớn hơn giá gốc"
      });
      return;
    }

    const finalStock = stock ?? 0;
    if (
      typeof finalStock !== "number" ||
      !Number.isInteger(finalStock) ||
      finalStock < 0
    ) {
      res.status(400).json({
        success: false,
        message: "Số lượng tồn kho không hợp lệ"
      });
      return;
    }

    // Kiểm tra danh mục tham chiếu nếu Admin có chọn
    let categoryId: mongoose.Types.ObjectId | null = null;
    const categoryNames = Array.isArray(categories)
      ? categories.map((c) => String(c).trim()).filter(Boolean)
      : [];

    if (category) {
      if (!mongoose.isValidObjectId(category)) {
        res.status(400).json({
          success: false,
          message: "ID danh mục không hợp lệ"
        });
        return;
      }

      const categoryDoc = await Category.findById(category);
      if (!categoryDoc) {
        res.status(404).json({
          success: false,
          message: "Danh mục không tồn tại"
        });
        return;
      }

      categoryId = categoryDoc._id as mongoose.Types.ObjectId;
      // Đồng bộ tên danh mục vào mảng categories để bộ lọc Trang chủ của Đức cũng tìm thấy
      if (!categoryNames.includes(categoryDoc.name)) {
        categoryNames.push(categoryDoc.name);
      }
    }

    const newBook = await Book.create({
      title: title.trim(),
      authors: Array.isArray(authors)
        ? authors.map((a) => String(a).trim()).filter(Boolean)
        : [],
      publisher: publisher?.trim(),
      publishedDate: publishedDate?.trim(),
      description: description?.trim(),
      isbn: isbn?.trim(),
      pageCount: typeof pageCount === "number" && pageCount >= 0 ? pageCount : 0,
      language: language?.trim() || "vi",
      thumbnail: thumbnail?.trim(),
      categories: categoryNames,
      category: categoryId,
      price,
      discountPrice,
      stock: finalStock,
      status: status === "inactive" ? "inactive" : "active",
      featured: Boolean(featured)
    });

    const populatedBook = await newBook.populate("category", "name slug");

    res.status(201).json({
      success: true,
      message: "Thêm sách thành công",
      data: populatedBook
    });
  } catch (error: unknown) {
    res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : "Lỗi server"
    });
  }
};

// GET /api/v1/books/admin/all - Lấy toàn bộ sách cho trang Admin (gồm cả sách inactive)
export const getAdminBooks = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
    const skip = (page - 1) * limit;

    const search = readString(req.query.search, 100);
    const filter: Record<string, unknown> = {};

    if (search) {
      const conditions = buildSearchConditions(search);
      if (conditions.length > 0) {
        filter.$and = conditions;
      }
    }

    const [books, total] = await Promise.all([
      Book.find(filter)
        .populate("category", "name slug")
        .sort({ createdAt: -1, _id: -1 })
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
      message: error instanceof Error ? error.message : "Lỗi server"
    });
  }
};