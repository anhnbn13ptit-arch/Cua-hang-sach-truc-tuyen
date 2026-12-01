import { useEffect, useState } from "react";
import axios from "axios";
import { getBooks } from "../api/bookApi";
import { getErrorMessage } from "../api/axios";
import type { Book } from "../types/book";

// Backend giới hạn tối đa 100 sách / request (xem getAllBooks)
const FETCH_LIMIT = 100;

export const useBooks = () => {
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    setLoading(true);
    setError(null);

    getBooks({ page: 1, limit: FETCH_LIMIT }, controller.signal)
      .then((res) => setBooks(res.data))
      .catch((err: unknown) => {
        if (axios.isCancel(err)) return;
        setError(getErrorMessage(err));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [attempt]);

  return { books, loading, error, reload: () => setAttempt((n) => n + 1) };
};
