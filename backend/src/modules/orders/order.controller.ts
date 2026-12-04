import { Request, Response, NextFunction } from 'express';
import Order from '../../models/Order';

// Lấy id người dùng đang đăng nhập (do authMiddleware gắn vào req.user)
const getUserId = (req: Request) => (req as any).user._id;

// Tạo lỗi kèm mã trạng thái, errorMiddleware sẽ đọc statusCode này
const httpError = (status: number, message: string) => {
  const err: any = new Error(message);
  err.statusCode = status;
  return err;
};

// POST /api/orders : tạo đơn
export const createOrder = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { items, shippingAddress } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      throw httpError(400, 'Giỏ hàng trống');
    }
    const totalPrice = items.reduce((s: number, i: any) => s + i.price * i.quantity, 0);
    const order = await Order.create({ user: getUserId(req), items, shippingAddress, totalPrice });
    res.status(201).json(order);
  } catch (e) { next(e); }
};

// GET /api/orders/my : lịch sử đơn của tôi
export const getMyOrders = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const orders = await Order.find({ user: getUserId(req) }).sort('-createdAt');
    res.json(orders);
  } catch (e) { next(e); }
};

// GET /api/orders : tất cả đơn (admin)
export const getAllOrders = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const orders = await Order.find().populate('user', 'name email').sort('-createdAt');
    res.json(orders);
  } catch (e) { next(e); }
};

// PATCH /api/orders/:id/status : đổi trạng thái (admin)
export const updateStatus = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true, runValidators: true }
    );
    if (!order) throw httpError(404, 'Không tìm thấy đơn hàng');
    res.json(order);
  } catch (e) { next(e); }
};

// PATCH /api/orders/:id/address : sửa địa chỉ (chỉ khi pending)
export const updateAddress = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const order: any = await Order.findOne({ _id: req.params.id, user: getUserId(req) });
    if (!order) throw httpError(404, 'Không tìm thấy đơn hàng');
    if (order.status !== 'pending') throw httpError(400, 'Chỉ sửa được đơn đang chờ xử lý');
    order.shippingAddress = req.body.shippingAddress;
    await order.save();
    res.json(order);
  } catch (e) { next(e); }
};

// PATCH /api/orders/:id/cancel : hủy đơn (chỉ khi pending)
export const cancelOrder = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const order: any = await Order.findOne({ _id: req.params.id, user: getUserId(req) });
    if (!order) throw httpError(404, 'Không tìm thấy đơn hàng');
    if (order.status !== 'pending') throw httpError(400, 'Không thể hủy đơn này');
    order.status = 'cancelled';
    await order.save();
    res.json(order);
  } catch (e) { next(e); }
};

// DELETE /api/orders/:id : xóa đơn (admin)
export const deleteOrder = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const order = await Order.findByIdAndDelete(req.params.id);
    if (!order) throw httpError(404, 'Không tìm thấy đơn hàng');
    res.json({ message: 'Đã xóa đơn hàng' });
  } catch (e) { next(e); }
};

// GET /api/orders/stats/revenue : doanh thu theo tháng (admin)
export const getRevenueStats = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const stats = await Order.aggregate([
      { $match: { status: 'delivered' } },
      {
        $group: {
          _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
          revenue: { $sum: '$totalPrice' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);
    res.json(stats);
  } catch (e) { next(e); }
};