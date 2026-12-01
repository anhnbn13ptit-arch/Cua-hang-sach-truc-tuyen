export interface Book {
  _id: string;
  googleBooksId: string;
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

  category?: string | null;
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