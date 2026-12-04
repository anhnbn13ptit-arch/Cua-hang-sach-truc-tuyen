export interface BookCategoryRef {
  _id: string;
  name: string;
  slug: string;
}

export interface Book {
  _id: string;
  googleBooksId?: string;
  title: string;
  authors: string[];
  publisher?: string;
  publishedDate?: string;
  description?: string;
  isbn?: string;
  pageCount: number;
  language?: string;
  thumbnail?: string;
  categories: string[];

  price: number;
  discountPrice?: number;
  stock: number;
  soldCount: number;

  category?: string | BookCategoryRef | null;
  status: "active" | "inactive";
  featured: boolean;
  averageRating: number;
  reviewCount: number;

  createdAt: string;
  updatedAt: string;
}

export interface Pagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface BookListResponse {
  success: boolean;
  data: Book[];
  pagination: Pagination;
}

export interface BookResponse {
  success: boolean;
  data: Book;
}

export interface BookCategory {
  name: string;
  count: number;
}

export interface CategoryListResponse {
  success: boolean;
  data: BookCategory[];
}

export type BookSort = "newest" | "bestselling" | "price_asc" | "price_desc";