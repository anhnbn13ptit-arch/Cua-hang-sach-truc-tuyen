import { useEffect, useState } from "react";
import axios from "axios";
import { getBooks, type GetBooksParams } from "../api/bookApi";
import { getErrorMessage } from "../api/axios";
import type { Book, Pagination } from "../types/book";

export const useBooks = (params: GetBooksParams = {}, enabled = true) => {
  const [books, setBooks] = useState<Book[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const paramsKey = JSON.stringify(params);

  useEffect(() => {
    if (!enabled) return;

    const controller = new AbortController();

    setLoading(true);
    setError(null);

    getBooks(JSON.parse(paramsKey) as GetBooksParams, controller.signal)
      .then((res) => {
        setBooks(res.data);
        setPagination(res.pagination);
      })
      .catch((err: unknown) => {
        if (axios.isCancel(err)) return;
        setError(getErrorMessage(err));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [paramsKey, enabled, attempt]);

  return {
    books,
    pagination,
    loading,
    error,
    reload: () => setAttempt((n) => n + 1)
  };
};