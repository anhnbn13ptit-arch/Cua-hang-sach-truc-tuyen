// TẠM THỜI để test. Giả lập đăng nhập bằng header:
//   x-user-id: ObjectId bất kỳ (24 ký tự hex)
//   x-user-role: admin (khi test API admin)
const protect = (req, res, next) => {
  const id = req.headers['x-user-id'];
  if (!id) return res.status(401).json({ message: 'Chưa đăng nhập' });
  req.user = { _id: id, role: req.headers['x-user-role'] || 'user' };
  next();
};

const admin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') return next();
  res.status(403).json({ message: 'Không đủ quyền admin' });
};

module.exports = { protect, admin };