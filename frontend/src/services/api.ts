import axios from "axios";
import type { BookListResponse } from "../types/book";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "http://localhost:5000/api/v1",
  timeout: 10000
});

export const getErrorMessage = (error: unknown): string => {
  if (axios.isAxiosError(error)) {
    return (
      error.response?.data?.message ??
      "Không kết nối được tới máy chủ. Hãy kiểm tra backend đã chạy chưa."
    );
  }
  return error instanceof Error ? error.message : "Đã có lỗi xảy ra";
};



interface GetBooksParams {
  page?: number;
  limit?: number;
}

export const getBooks = async (
  params: GetBooksParams = {},
  signal?: AbortSignal
): Promise<BookListResponse> => {
  const { data } = await api.get<BookListResponse>("/books", {
    params,
    signal
  });
  return data;
};