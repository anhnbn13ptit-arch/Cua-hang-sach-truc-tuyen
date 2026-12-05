import { NextFunction, Request, Response } from "express";

// Lỗi có mã trạng thái, dùng: throw new AppError(404, "Không tìm thấy")
export class AppError extends Error {
  statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

// Đường dẫn không tồn tại -> 404
export const notFound = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  next(new AppError(404, `Không tìm thấy đường dẫn: ${req.originalUrl}`));
};

// Xử lý lỗi chung, đặt SAU tất cả route
export const errorHandler = (
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  let status: number = err.statusCode || err.status || 500;
  let message: string = err.message || "Lỗi server";

  // Mongoose: dữ liệu không hợp lệ (thiếu trường, sai enum, min/max...)
  if (err.name === "ValidationError" && err.errors) {
    status = 400;
    message = Object.values(err.errors)
      .map((e: any) => e.message)
      .join(", ");
  }

  // Mongoose: ID sai định dạng
  if (err.name === "CastError") {
    status = 400;
    message = "ID không hợp lệ";
  }

  // MongoDB: trùng giá trị unique
  if (err.code === 11000) {
    status = 409;
    message = "Dữ liệu đã tồn tại";
  }

  // JWT hỏng hoặc hết hạn
  if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    status = 401;
    message = "Phiên đăng nhập không hợp lệ hoặc đã hết hạn";
  }

  // JSON gửi lên bị sai cú pháp
  if (err.type === "entity.parse.failed") {
    status = 400;
    message = "Dữ liệu JSON không hợp lệ";
  }

  // Lỗi server: ghi log, không lộ chi tiết cho người dùng
  if (status >= 500) {
    console.error(err);
    message = "Lỗi server, vui lòng thử lại sau";
  }

  res.status(status).json({ success: false, message });
};