import { api } from "./axios";
import type { BookListResponse } from "../types/book";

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
