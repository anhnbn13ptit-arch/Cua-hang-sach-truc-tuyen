import { Router } from 'express';
import * as c from './order.controller';
import { authenticate, authorize } from '../../middlewares/auth';

const router = Router();
const admin = authorize('admin');

router.post('/', authenticate, c.createOrder);
router.get('/my', authenticate, c.getMyOrders);
router.get('/stats/revenue', authenticate, admin, c.getRevenueStats);
router.get('/', authenticate, admin, c.getAllOrders);
router.patch('/:id/status', authenticate, admin, c.updateStatus);
router.patch('/:id/address', authenticate, c.updateAddress);
router.patch('/:id/cancel', authenticate, c.cancelOrder);
router.delete('/:id', authenticate, admin, c.deleteOrder);

export default router;