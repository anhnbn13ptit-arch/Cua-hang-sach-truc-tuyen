import { api } from "./axios";

export interface CategoryItem {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  bookCount?: number;
  createdAt: string;
}

interface CategoryListResponse {
  success: boolean;
  data: CategoryItem[];
}

interface CategoryResponse {
  success: boolean;
  message: string;
  data: CategoryItem;
}

export const getAdminCategories = async (): Promise<CategoryItem[]> => {
  const { data } = await api.get<CategoryListResponse>("/categories");
  return data.data;
};

export const createCategory = async (payload: {
  name: string;
  description?: string;
}): Promise<CategoryItem> => {
  const { data } = await api.post<CategoryResponse>("/categories", payload);
  return data.data;
};

export const updateCategory = async (
  id: string,
  payload: { name?: string; description?: string }
): Promise<CategoryItem> => {
  const { data } = await api.put<CategoryResponse>(
    `/categories/${encodeURIComponent(id)}`,
    payload
  );
  return data.data;
};

export const deleteCategory = async (id: string): Promise<void> => {
  await api.delete(`/categories/${encodeURIComponent(id)}`);
};