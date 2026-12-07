import { NextFunction, Request, Response } from "express";
import User, { IUser, UserRole } from "../models/user";
import { verifyToken } from "../modules/auth/auth.service";

declare global {
  namespace Express {
    interface Request {
      user?: IUser;
    }
  }
}

export const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const header = req.headers.authorization;

  if (!header?.startsWith("Bearer ")) {
    res.status(401).json({
      success: false,
      message: "Vui lòng đăng nhập"
    });
    return;
  }

  try {
    const userId = verifyToken(header.slice(7));

    const user = await User.findById(userId);

    if (!user) {
      res.status(401).json({
        success: false,
        message: "Tài khoản không tồn tại"
      });
      return;
    }

    req.user = user;
    next();
  } catch {
    res.status(401).json({
      success: false,
      message: "Phiên đăng nhập không hợp lệ hoặc đã hết hạn"
    });
  }
};

export const authorize =
  (...roles: UserRole[]) =>
  (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        message: "Bạn không có quyền thực hiện thao tác này"
      });
      return;
    }

    next();
  };
