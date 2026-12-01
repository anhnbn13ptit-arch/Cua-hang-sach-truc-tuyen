import { useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  SearchX
} from "lucide-react";
import Header from "../components/Header";
import BookCard from "../components/BookCard";
import { useBooks } from "../hooks/useBooks";
import { normalizeText } from "../utils/format";
import type { Book } from "../types/book";
import "./MainPage.css";

const PAGE_SIZE = 12;
const MAX_CATEGORIES = 8;

interface ShelfProps {
  title: string;
  books: Book[];
  onAddToCart: (book: Book) => void;
}

// Hàng sách cuộn ngang
const Shelf = ({ title, books, onAddToCart }: ShelfProps) => {
  const trackRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: 1 | -1) =>
    trackRef.current?.scrollBy({ left: direction * 520, behavior: "smooth" });

  if (books.length === 0) return null;

  return (
    <section className="section">
      <div className="section__head">
        <h2>{title}</h2>
        <div className="section__nav">
          <button type="button" onClick={() => scroll(-1)} aria-label="Cuộn sang trái">
            <ChevronLeft size={20} />
          </button>
          <button type="button" onClick={() => scroll(1)} aria-label="Cuộn sang phải">
            <ChevronRight size={20} />
          </button>
        </div>
      </div>
      <div className="shelf" ref={trackRef}>
        {books.map((book) => (
          <BookCard key={book._id} book={book} onAddToCart={onAddToCart} />
        ))}
      </div>
    </section>
  );
};

const MainPage = () => {
  const { books, loading, error, reload } = useBooks();

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [page, setPage] = useState(1);
  const [cartCount, setCartCount] = useState(0);

  const allBooksRef = useRef<HTMLElement>(null);

  const activeBooks = useMemo(
    () => books.filter((b) => b.status === "active"),
    [books]
  );

  // Thể loại phổ biến nhất
  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    activeBooks.forEach((b) =>
      b.categories.forEach((c) => counts.set(c, (counts.get(c) ?? 0) + 1))
    );
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, MAX_CATEGORIES)
      .map(([name]) => name);
  }, [activeBooks]);

  const featured = useMemo(
    () => activeBooks.filter((b) => b.featured).slice(0, 12),
    [activeBooks]
  );

  const bestsellers = useMemo(
    () =>
      [...activeBooks]
        .filter((b) => b.soldCount > 0)
        .sort((a, b) => b.soldCount - a.soldCount)
        .slice(0, 12),
    [activeBooks]
  );

  const filtered = useMemo(() => {
    const q = normalizeText(query.trim());
    return activeBooks.filter((b) => {
      const matchCategory = category === "all" || b.categories.includes(category);
      const matchQuery =
        !q || normalizeText(`${b.title} ${b.authors.join(" ")}`).includes(q);
      return matchCategory && matchQuery;
    });
  }, [activeBooks, query, category]);

  const isFiltering = query.trim() !== "" || category !== "all";
  const totalPages = Math.max(Math.ceil(filtered.length / PAGE_SIZE), 1);
  const pageBooks = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const heroCovers = (bestsellers.length > 0 ? bestsellers : activeBooks)
    .filter((b) => b.thumbnail)
    .slice(0, 3);

  const handleQueryChange = (value: string) => {
    setQuery(value);
    setPage(1);
  };

  const handleCategoryChange = (value: string) => {
    setCategory(value);
    setPage(1);
  };

  const handlePageChange = (next: number) => {
    setPage(next);
    allBooksRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const resetFilters = () => {
    setQuery("");
    setCategory("all");
    setPage(1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Tạm thời chỉ đếm số lượng, khi có API giỏ hàng thì gọi ở đây
  const handleAddToCart = () => setCartCount((n) => n + 1);

  return (
    <>
      <Header
        query={query}
        onQueryChange={handleQueryChange}
        cartCount={cartCount}
        onHome={resetFilters}
      />

      <main>
        {!isFiltering && (
          <section className="hero">
            <div className="container hero__inner">
              <div className="hero__text">
                <h1>Tìm cuốn sách tiếp theo của bạn</h1>
                <p>
                  {activeBooks.length > 0
                    ? `${activeBooks.length} đầu sách đang có tại cửa hàng, giao tận nơi.`
                    : "Sách mới được cập nhật mỗi tuần."}
                </p>
                <button
                  type="button"
                  className="btn"
                  onClick={() =>
                    allBooksRef.current?.scrollIntoView({ behavior: "smooth" })
                  }
                >
                  Xem tất cả sách
                </button>
              </div>

              {heroCovers.length > 0 && (
                <div className="hero__covers" aria-hidden>
                  {heroCovers.map((b) => (
                    <img key={b._id} src={b.thumbnail} alt="" />
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        <div className="container">
          {error && (
            <div className="notice" role="alert">
              <AlertCircle size={20} aria-hidden />
              <p>{error}</p>
              <button type="button" className="btn btn--small" onClick={reload}>
                <RefreshCw size={16} aria-hidden /> Thử lại
              </button>
            </div>
          )}

          {!error && !isFiltering && !loading && (
            <>
              <Shelf title="Sách nổi bật" books={featured} onAddToCart={handleAddToCart} />
              <Shelf title="Bán chạy nhất" books={bestsellers} onAddToCart={handleAddToCart} />
            </>
          )}

          <section className="section" ref={allBooksRef}>
            <div className="section__head">
              <h2>
                {isFiltering ? `Kết quả (${filtered.length})` : "Tất cả sách"}
              </h2>
            </div>

            {categories.length > 0 && (
              <div className="chips" role="group" aria-label="Lọc theo thể loại">
                {["all", ...categories].map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`chip ${category === c ? "chip--on" : ""}`}
                    aria-pressed={category === c}
                    onClick={() => handleCategoryChange(c)}
                  >
                    {c === "all" ? "Tất cả" : c}
                  </button>
                ))}
              </div>
            )}

            {loading && (
              <div className="grid" aria-busy="true">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="skeleton" />
                ))}
              </div>
            )}

            {!loading && !error && filtered.length === 0 && (
              <div className="empty">
                <SearchX size={40} aria-hidden />
                <p>
                  {isFiltering
                    ? "Không tìm thấy sách phù hợp. Thử từ khóa khác hoặc bỏ bộ lọc thể loại."
                    : "Cửa hàng chưa có sách nào. Hãy nhập sách từ Google Books vào kho."}
                </p>
                {isFiltering && (
                  <button type="button" className="btn btn--small" onClick={resetFilters}>
                    Xóa bộ lọc
                  </button>
                )}
              </div>
            )}

            {!loading && pageBooks.length > 0 && (
              <div className="grid">
                {pageBooks.map((book) => (
                  <BookCard key={book._id} book={book} onAddToCart={handleAddToCart} />
                ))}
              </div>
            )}

            {totalPages > 1 && (
              <nav className="pager" aria-label="Phân trang">
                <button
                  type="button"
                  disabled={page === 1}
                  onClick={() => handlePageChange(page - 1)}
                  aria-label="Trang trước"
                >
                  <ChevronLeft size={20} />
                </button>
                <span>
                  Trang {page} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page === totalPages}
                  onClick={() => handlePageChange(page + 1)}
                  aria-label="Trang sau"
                >
                  <ChevronRight size={20} />
                </button>
              </nav>
            )}
          </section>
        </div>
      </main>

      <footer className="footer">
        <div className="container">© {new Date().getFullYear()} Bookstore</div>
      </footer>
    </>
  );
};

export default MainPage;
