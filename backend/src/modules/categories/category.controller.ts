import { Request, Response } from "express";
import mongoose from "mongoose";
import Category from "../../models/category";
import Book from "../../models/book";

interface CategoryBody {
  name?: string;
  description?: string;
}

// Kiểm tra lỗi trùng dữ liệu của MongoDB (trùng name hoặc slug)
const isDuplicateKeyError = (error: unknown): boolean => {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === 11000
  );
};

// GET /api/v1/categories - Lấy tất cả danh mục (kèm số lượng sách trong từng danh mục)
export const getAllCategories = async (
  _req: Request,
  res: Response
): Promise<void> => {
  try {
    const [categories, bookCounts] = await Promise.all([
      Category.find().sort({ createdAt: -1 }).lean(),
      Book.aggregate<{ _id: mongoose.Types.ObjectId; count: number }>([
        { $match: { category: { $ne: null } } },
        { $group: { _id: "$category", count: { $sum: 1 } } }
      ])
    ]);

    // Tạo map để tra nhanh số sách theo id danh mục
    const countMap = new Map(
      bookCounts.map((item) => [String(item._id), item.count])
    );

    const result = categories.map((cat) => ({
      ...cat,
      bookCount: countMap.get(String(cat._id)) ?? 0
    }));

    res.status(200).json({
      success: true,
      data: result
    });
  } catch (error: unknown) {
    res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : "Lỗi server"
    });
  }
};

// GET /api/v1/categories/:id - Lấy chi tiết 1 danh mục
export const getCategoryById = async (
  req: Request<{ id: string }>,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({
        success: false,
        message: "ID danh mục không hợp lệ"
      });
      return;
    }

    const category = await Category.findById(id);

    if (!category) {
      res.status(404).json({
        success: false,
        message: "Không tìm thấy danh mục"
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: category
    });
  } catch (error: unknown) {
    res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : "Lỗi server"
    });
  }
};

// POST /api/v1/categories - Tạo danh mục mới (Admin)
export const createCategory = async (
  req: Request<object, object, CategoryBody>,
  res: Response
): Promise<void> => {
  try {
    const { name, description } = req.body;

    if (typeof name !== "string" || !name.trim()) {
      res.status(400).json({
        success: false,
        message: "Tên danh mục không được để trống"
      });
      return;
    }

    const trimmedName = name.trim();
    if (trimmedName.length > 100) {
      res.status(400).json({
        success: false,
        message: "Tên danh mục tối đa 100 ký tự"
      });
      return;
    }

    if (description !== undefined && typeof description !== "string") {
      res.status(400).json({
        success: false,
        message: "Mô tả danh mục không hợp lệ"
      });
      return;
    }

    const category = await Category.create({
      name: trimmedName,
      description: description?.trim() ?? ""
    });

    res.status(201).json({
      success: true,
      message: "Tạo danh mục thành công",
      data: category
    });
  } catch (error: unknown) {
    if (isDuplicateKeyError(error)) {
      res.status(409).json({
        success: false,
        message: "Danh mục này đã tồn tại"
      });
      return;
    }

    res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : "Lỗi server"
    });
  }
};

// PUT /api/v1/categories/:id - Cập nhật danh mục (Admin)
export const updateCategory = async (
  req: Request<{ id: string }, object, CategoryBody>,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({
        success: false,
        message: "ID danh mục không hợp lệ"
      });
      return;
    }

    if (name === undefined && description === undefined) {
      res.status(400).json({
        success: false,
        message: "Không có dữ liệu cần cập nhật"
      });
      return;
    }

    const category = await Category.findById(id);

    if (!category) {
      res.status(404).json({
        success: false,
        message: "Không tìm thấy danh mục"
      });
      return;
    }

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        res.status(400).json({
          success: false,
          message: "Tên danh mục không được để trống"
        });
        return;
      }
      if (name.trim().length > 100) {
        res.status(400).json({
          success: false,
          message: "Tên danh mục tối đa 100 ký tự"
        });
        return;
      }
      category.name = name.trim();
    }

    if (description !== undefined) {
      if (typeof description !== "string") {
        res.status(400).json({
          success: false,
          message: "Mô tả danh mục không hợp lệ"
        });
        return;
      }
      category.description = description.trim();
    }

    // Dùng save() thay vì findByIdAndUpdate để hook pre('validate') tự cập nhật lại slug
    await category.save();

    res.status(200).json({
      success: true,
      message: "Cập nhật danh mục thành công",
      data: category
    });
  } catch (error: unknown) {
    if (isDuplicateKeyError(error)) {
      res.status(409).json({
        success: false,
        message: "Tên danh mục đã tồn tại"
      });
      return;
    }

    res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : "Lỗi server"
    });
  }
};

// DELETE /api/v1/categories/:id - Xóa danh mục (Admin)
export const deleteCategory = async (
  req: Request<{ id: string }>,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({
        success: false,
        message: "ID danh mục không hợp lệ"
      });
      return;
    }

    const category = await Category.findById(id);

    if (!category) {
      res.status(404).json({
        success: false,
        message: "Không tìm thấy danh mục"
      });
      return;
    }

    // Chặn xóa nếu vẫn còn sách đang gán vào danh mục này
    const bookCount = await Book.countDocuments({ category: id });
    if (bookCount > 0) {
      res.status(400).json({
        success: false,
        message: `Không thể xóa danh mục đang có ${bookCount} cuốn sách`
      });
      return;
    }

    await category.deleteOne();

    res.status(200).json({
      success: true,
      message: "Xóa danh mục thành công"
    });
  } catch (error: unknown) {
    res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : "Lỗi server"
    });
  }
};