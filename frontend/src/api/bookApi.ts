import { api } from "./axios";
import type {
  Book,
  BookCategory,
  BookListResponse,
  BookResponse,
  BookSort,
  CategoryListResponse
} from "../types/book";

export interface GetBooksParams {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  featured?: boolean;
  sort?: BookSort;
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

export const getCategories = async (
  limit = 10,
  signal?: AbortSignal
): Promise<BookCategory[]> => {
  const { data } = await api.get<CategoryListResponse>("/books/categories", {
    params: { limit },
    signal
  });
  return data.data;
};

export const getBookById = async (
  id: string,
  signal?: AbortSignal
): Promise<Book> => {
  const { data } = await api.get<BookResponse>(
    `/books/${encodeURIComponent(id)}`,
    { signal }
  );
  return data.data;
};