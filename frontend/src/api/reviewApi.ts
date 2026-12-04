import { api } from "./axios";

export interface ReviewUser {
  _id: string;
  name: string;
  email: string;
}

export interface BookReview {
  _id: string;
  book: string;
  user: ReviewUser;
  rating: number;
  comment: string;
  createdAt: string;
  updatedAt: string;
}

interface ReviewListResponse {
  success: boolean;
  data: BookReview[];
}

interface ReviewResponse {
  success: boolean;
  message: string;
  data: BookReview;
}

export const getBookReviews = async (
  bookId: string,
  signal?: AbortSignal
): Promise<BookReview[]> => {
  const { data } = await api.get<ReviewListResponse>(
    `/books/${encodeURIComponent(bookId)}/reviews`,
    { signal }
  );
  return data.data;
};

export const createBookReview = async (
  bookId: string,
  payload: { rating: number; comment: string }
): Promise<BookReview> => {
  const { data } = await api.post<ReviewResponse>(
    `/books/${encodeURIComponent(bookId)}/reviews`,
    payload
  );
  return data.data;
};

export const updateBookReview = async (
  bookId: string,
  reviewId: string,
  payload: { rating: number; comment: string }
): Promise<BookReview> => {
  const { data } = await api.put<ReviewResponse>(
    `/books/${encodeURIComponent(bookId)}/reviews/${encodeURIComponent(reviewId)}`,
    payload
  );
  return data.data;
};

export const deleteBookReview = async (
  bookId: string,
  reviewId: string
): Promise<void> => {
  await api.delete(
    `/books/${encodeURIComponent(bookId)}/reviews/${encodeURIComponent(reviewId)}`
  );
};