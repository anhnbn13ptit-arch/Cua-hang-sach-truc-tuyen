import { Request, Response } from "express";
import User from "../../models/user";
import {
  DUMMY_HASH,
  comparePassword,
  hashPassword,
  signToken,
  toPublicUser
} from "./auth.service";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const isDuplicateKeyError = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  error.code === 11000;

export const register = async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, email, password } = req.body ?? {};

    if (
      typeof name !== "string" ||
      name.trim().length < 2 ||
      name.trim().length > 50
    ) {
      res.status(400).json({
        success: false,
        message: "Tên phải từ 2 đến 50 ký tự"
      });
      return;
    }

    if (typeof email !== "string" || !EMAIL_REGEX.test(email.trim())) {
      res.status(400).json({
        success: false,
        message: "Email không hợp lệ"
      });
      return;
    }

    if (
      typeof password !== "string" ||
      password.length < 8 ||
      password.length > 72
    ) {
      res.status(400).json({
        success: false,
        message: "Mật khẩu phải từ 8 đến 72 ký tự"
      });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      res.status(409).json({
        success: false,
        message: "Email này đã được đăng ký"
      });
      return;
    }

    // Luôn tạo role "user", không bao giờ nhận role từ client
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: await hashPassword(password),
      role: "user",
    });

    res.status(201).json({
      success: true,
      message: "Đăng ký thành công",
      data: {
        token: signToken(user),
        user: toPublicUser(user)
      }
    });
  } catch (error: unknown) {
    if (isDuplicateKeyError(error)) {
      res.status(409).json({
        success: false,
        message: "Email này đã được đăng ký"
      });
      return;
    }

    res.status(500).json({
      success: false,
      message: "Không thể đăng ký, vui lòng thử lại sau"
    });
  }
};

export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body ?? {};

    if (typeof email !== "string" || typeof password !== "string") {
      res.status(400).json({
        success: false,
        message: "Vui lòng nhập email và mật khẩu"
      });
      return;
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase()
    }).select("+password");

    const isMatch = await comparePassword(
      password,
      user?.password ?? DUMMY_HASH
    );

    // Dùng chung một thông báo để không lộ email nào đã đăng ký
    if (!user || !isMatch) {
      res.status(401).json({
        success: false,
        message: "Email hoặc mật khẩu không đúng"
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Đăng nhập thành công",
      data: {
        token: signToken(user),
        user: toPublicUser(user)
      }
    });
  } catch {
    res.status(500).json({
      success: false,
      message: "Không thể đăng nhập, vui lòng thử lại sau"
    });
  }
};

// Lấy thông tin tài khoản đang đăng nhập
export const getMe = (req: Request, res: Response): void => {
  if (!req.user) {
    res.status(401).json({
      success: false,
      message: "Vui lòng đăng nhập"
    });
    return;
  }

  res.status(200).json({
    success: true,
    data: toPublicUser(req.user)
  });
};

// Cập nhật hồ sơ 
export const updateProfile = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Vui lòng đăng nhập"
      });
      return;
    }

    const { name } = req.body ?? {};

    if (
      typeof name !== "string" ||
      name.trim().length < 2 ||
      name.trim().length > 50
    ) {
      res.status(400).json({
        success: false,
        message: "Tên phải từ 2 đến 50 ký tự"
      });
      return;
    }

    const user = await User.findByIdAndUpdate(
      req.user._id.toString(),
      { $set: { name: name.trim() } },
      { new: true, runValidators: true }
    );

    if (!user) {
      res.status(401).json({
        success: false,
        message: "Tài khoản không tồn tại"
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Cập nhật hồ sơ thành công",
      data: toPublicUser(user)
    });
  } catch {
    res.status(500).json({
      success: false,
      message: "Không thể cập nhật hồ sơ, vui lòng thử lại sau"
    });
  }
};

// Đổi mật khẩu
export const changePassword = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Vui lòng đăng nhập"
      });
      return;
    }

    const { currentPassword, newPassword } = req.body ?? {};

    if (typeof currentPassword !== "string" || typeof newPassword !== "string") {
      res.status(400).json({
        success: false,
        message: "Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới"
      });
      return;
    }

    if (newPassword.length < 8 || newPassword.length > 72) {
      res.status(400).json({
        success: false,
        message: "Mật khẩu mới phải từ 8 đến 72 ký tự"
      });
      return;
    }

    const user = await User.findById(req.user._id.toString()).select("+password");

    if (!user) {
      res.status(401).json({
        success: false,
        message: "Tài khoản không tồn tại"
      });
      return;
    }

    const isMatch = await comparePassword(currentPassword, user.password);

    if (!isMatch) {
      res.status(400).json({
        success: false,
        message: "Mật khẩu hiện tại không đúng"
      });
      return;
    }

    if (currentPassword === newPassword) {
      res.status(400).json({
        success: false,
        message: "Mật khẩu mới phải khác mật khẩu hiện tại"
      });
      return;
    }

    user.password = await hashPassword(newPassword);
    await user.save();

    res.status(200).json({
      success: true,
      message: "Đổi mật khẩu thành công"
    });
  } catch {
    res.status(500).json({
      success: false,
      message: "Không thể đổi mật khẩu, vui lòng thử lại sau"
    });
  }
};
export const deleteAccount = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Vui lòng đăng nhập"
      });
      return;
    }

    // Tránh vô tình xóa mất tài khoản quản trị
    if (req.user.role === "admin") {
      res.status(403).json({
        success: false,
        message: "Tài khoản quản trị không thể tự xóa"
      });
      return;
    }

    const { password } = req.body ?? {};

    if (typeof password !== "string" || password.length === 0) {
      res.status(400).json({
        success: false,
        message: "Vui lòng nhập mật khẩu để xác nhận"
      });
      return;
    }

    const user = await User.findById(req.user._id.toString()).select("+password");

    if (!user) {
      res.status(401).json({
        success: false,
        message: "Tài khoản không tồn tại"
      });
      return;
    }

    const isMatch = await comparePassword(password, user.password);

    if (!isMatch) {
      res.status(400).json({
        success: false,
        message: "Mật khẩu không đúng"
      });
      return;
    }

    await user.deleteOne();

    res.status(200).json({
      success: true,
      message: "Đã xóa tài khoản"
    });
  } catch {
    res.status(500).json({
      success: false,
      message: "Không thể xóa tài khoản, vui lòng thử lại sau"
    });
  }
};