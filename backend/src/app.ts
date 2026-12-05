import categoryRoute from "./modules/categories/category.route";
import express from "express";
import cors from "cors";

import googleBooksRoute from "./modules/googleBooks/googleBooks.route";
import bookRoute from "./modules/books/book.route";
import authRoute from "./modules/auth/auth.route";
import orderRoutes from './modules/orders/order.route';

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Bookstore API is running"
  });
});

app.use("/api/v1/auth", authRoute);
app.use("/api/v1/google-books", googleBooksRoute);
app.use("/api/v1/books", bookRoute);
app.use("/api/v1/categories", categoryRoute);
app.use('/api/orders', orderRoutes);

app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found"
  });
});

app.use(
  (
    err: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    const error = err as {
      statusCode?: number;
      status?: number;
      name?: string;
      message?: string;
    };

    let statusCode = error?.statusCode ?? error?.status ?? 500;
    let message = error?.message || "Lỗi máy chủ";

    if (error?.name === "CastError") {
      statusCode = 400;
      message = "ID không hợp lệ";
    } else if (error?.name === "ValidationError") {
      statusCode = 400;
    }

    res.status(statusCode).json({
      success: false,
      message
    });
  }
);

export default app;
