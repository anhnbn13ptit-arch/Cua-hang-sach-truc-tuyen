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

export interface BookFormPayload {
  title: string;
  authors: string[];
  publisher?: string;
  publishedDate?: string;
  description?: string;
  isbn?: string;
  pageCount?: number;
  language?: string;
  thumbnail?: string;
  category?: string | null;
  price: number;
  discountPrice?: number;
  stock: number;
  status: "active" | "inactive";
  featured: boolean;
}

export const getAdminBooks = async (params?: {
  page?: number;
  limit?: number;
  search?: string;
}): Promise<BookListResponse> => {
  const { data } = await api.get<BookListResponse>("/books/admin/all", {
    params
  });
  return data;
};

export const createBook = async (payload: BookFormPayload): Promise<Book> => {
  const { data } = await api.post<BookResponse>("/books", payload);
  return data.data;
};

export const updateBook = async (
  id: string,
  payload: Partial<BookFormPayload>
): Promise<Book> => {
  const { data } = await api.patch<BookResponse>(
    `/books/${encodeURIComponent(id)}`,
    payload
  );
  return data.data;
};

export const deleteBook = async (id: string): Promise<void> => {
  await api.delete(`/books/${encodeURIComponent(id)}`);
};

export interface GoogleBookItem {
  googleBooksId: string;
  title: string;
  authors: string[];
  publisher: string;
  publishedDate: string;
  description: string;
  isbn: string;
  pageCount: number;
  language: string;
  thumbnail: string;
  categories: string[];
}

interface GoogleBookSearchResponse {
  success: boolean;
  data: {
    totalItems: number;
    books: GoogleBookItem[];
  };
}

export interface ImportGoogleBookPayload {
  price: number;
  discountPrice?: number;
  stock: number;
}

export const searchGoogleBooks = async (
  q: string,
  maxResults = 12
): Promise<GoogleBookItem[]> => {
  const { data } = await api.get<GoogleBookSearchResponse>(
    "/google-books/search",
    {
      params: { q, maxResults }
    }
  );
  return data.data.books;
};

export const importGoogleBook = async (
  volumeId: string,
  payload: ImportGoogleBookPayload
): Promise<Book> => {
  const { data } = await api.post<BookResponse>(
    `/books/import/google-books/${encodeURIComponent(volumeId)}`,
    payload
  );
  return data.data;
};