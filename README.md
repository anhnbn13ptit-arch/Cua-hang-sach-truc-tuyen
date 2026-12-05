# Cửa hàng sách trực tuyến (Bookstore)

Bài tập lớn môn Lập trình Web — Ứng dụng web fullstack bán sách trực tuyến (tham khảo mô hình Fahasa, IPM, NXB Kim Đồng).

## 1. Link Demo (Deploy)
- **Frontend:** *(Dán link Vercel sau khi deploy ở Bước 4)*
- **Backend API:** *(Dán link Render sau khi deploy ở Bước 3)*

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