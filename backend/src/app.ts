import express from "express";
import cors from "cors";

import googleBooksRoute from "./modules/googleBooks/googleBooks.route";
import bookRoute from "./modules/books/book.route";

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

app.use("/api/v1/google-books", googleBooksRoute);
app.use("/api/v1/books", bookRoute);

// Route không tồn tại
app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found"
  });
});

app.use('/api/orders', orderRoutes);

export default app;

