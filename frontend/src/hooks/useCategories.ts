import { useEffect, useState } from "react";
import axios from "axios";
import { getCategories } from "../api/bookApi";
import type { BookCategory } from "../types/book";

export const useCategories = (limit = 8) => {
  const [categories, setCategories] = useState<BookCategory[]>([]);

  useEffect(() => {
    const controller = new AbortController();

    getCategories(limit, controller.signal)
      .then(setCategories)
      .catch((err: unknown) => {
        if (axios.isCancel(err)) return;
        setCategories([]);
      });

    return () => controller.abort();
  }, [limit]);

  return categories;
};