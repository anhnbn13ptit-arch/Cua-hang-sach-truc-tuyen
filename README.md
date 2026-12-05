# Cửa hàng sách trực tuyến (Bookstore)

Bài tập lớn môn Lập trình Web — Ứng dụng web fullstack bán sách trực tuyến (tham khảo mô hình Fahasa, IPM, NXB Kim Đồng).

## 1. Link Demo (Deploy)
- **Frontend:** https://cua-hang-sach-truc-tuyen.vercel.app
- **Backend API:** https://cua-hang-sach-truc-tuyen.onrender.com

## 2. Công nghệ sử dụng
- **Frontend:** React 19, TypeScript, Vite, React Router, Redux Toolkit, Context API, Axios, Lucide Icons
- **Backend:** Node.js, Express 5, TypeScript, JWT, bcryptjs
- **Database:** MongoDB Atlas, Mongoose

## 3. Phân công công việc

| Thành viên | Chức năng phụ trách | Frontend | Backend & CSDL |
| :--- | :--- | :--- | :--- |
| **Đức** | Giao diện chính, Người dùng, Đăng nhập, Tìm kiếm | Trang chủ, Tìm kiếm & Bộ lọc, Đăng nhập/Đăng ký, Hồ sơ, AuthContext, ProtectedRoute | `/api/v1/auth`, `/api/v1/google-books`, tìm kiếm & phân trang; kết nối MongoDB, Schema User, JWT, bcrypt, phân quyền |
| **Nhật Anh** | Quản lý Sách & Danh mục (Admin), Chi tiết sách, Đánh giá | Trang chi tiết sách, khu vực Đánh giá, Trang Admin quản lý Sách & Danh mục (thêm, sửa, xóa) | `/api/v1/books` (thêm thủ công, danh sách admin), `/api/v1/categories` CRUD, `/api/v1/books/:id/reviews`; Schema Category, Review, cập nhật Book; Git, README, Deploy |
| **Tùng** | Giỏ hàng, Đặt hàng, Lịch sử & Quản lý đơn hàng | Trang Giỏ hàng (Redux Toolkit), Thanh toán, Lịch sử đơn hàng, Admin quản lý đơn | `/api/orders` (tạo đơn, cập nhật trạng thái, hủy đơn), thống kê doanh thu; Schema Order |

## 4. Hướng dẫn cài đặt và chạy trên máy (Local)

### Yêu cầu
- Node.js >= 18
- Tài khoản MongoDB Atlas (hoặc MongoDB local)

### Bước 1: Clone dự án
```bash
git clone [https://github.com/anhnbn13ptit-arch/Cua-hang-sach-truc-tuyen.git](https://github.com/anhnbn13ptit-arch/Cua-hang-sach-truc-tuyen.git)
cd Cua-hang-sach-truc-tuyen
```

### Bước 2: Chạy Backend
```bash
cd backend
npm install
```

Tạo file `.env` trong thư mục `backend/` dựa theo file `backend/.env.example` và điền đầy đủ giá trị (`MONGODB_URI`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, ...).

Khởi chạy server backend:
```bash
npm run dev
```

Backend chạy mặc định tại `http://localhost:5000`.

### Bước 3: Chạy Frontend
Mở một cửa sổ Terminal mới:
```bash
cd frontend
npm install
npm run dev
```

Frontend chạy mặc định tại `http://localhost:5173`.

## 5. Các API chính
- **Auth:** `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `GET /api/v1/auth/me`
- **Sách:** `GET /api/v1/books`, `GET /api/v1/books/:id`, `GET /api/v1/books/admin/all`, `POST /api/v1/books`, `PATCH /api/v1/books/:id`, `DELETE /api/v1/books/:id`
- **Danh mục:** `GET /api/v1/categories`, `POST /api/v1/categories`, `PUT /api/v1/categories/:id`, `DELETE /api/v1/categories/:id`
- **Đánh giá:** `GET /api/v1/books/:id/reviews`, `POST /api/v1/books/:id/reviews`, `PUT /api/v1/books/:id/reviews/:reviewId`, `DELETE /api/v1/books/:id/reviews/:reviewId`
- **Đơn hàng:** `POST /api/orders`, `GET /api/orders/my`, `GET /api/orders`, `GET /api/orders/stats/revenue`, `PATCH /api/orders/:id/status`, `PATCH /api/orders/:id/address`, `PATCH /api/orders/:id/cancel`, `DELETE /api/orders/:id`