import { Router } from 'express';
import * as c from './order.controller';

// middleware là file .js nên dùng require
const { protect, admin } = require('../../middlewares/tempAuth');

const router = Router();

router.post('/', protect, c.createOrder);                        // tạo đơn
router.get('/my', protect, c.getMyOrders);                       // lịch sử đơn của tôi
router.get('/stats/revenue', protect, admin, c.getRevenueStats); // thống kê doanh thu
router.get('/', protect, admin, c.getAllOrders);                 // tất cả đơn (admin)
router.patch('/:id/status', protect, admin, c.updateStatus);     // đổi trạng thái
router.patch('/:id/address', protect, c.updateAddress);          // sửa địa chỉ
router.patch('/:id/cancel', protect, c.cancelOrder);             // hủy đơn
router.delete('/:id', protect, admin, c.deleteOrder);            // xóa đơn

export default router;