import { useRef, useState } from "react";
import {
  AlertCircle,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  SearchX
} from "lucide-react";
import Header from "../components/Header";
import BookCard from "../components/BookCard";
import { useBooks } from "../hooks/useBooks";
import { useCategories } from "../hooks/useCategories";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import type { Book, BookSort } from "../types/book";
import "../styles/MainPage.css";
import { useDispatch, useSelector } from "react-redux";
import { addToCart } from "../redux/cartSlice";
import { getDiscountPercent } from "../utils/format";


type CartState = { cart: { items: { quantity: number }[] } };
const PAGE_SIZE = 12;
const MAX_CATEGORIES = 8;

const SORT_OPTIONS: { value: BookSort; label: string }[] = [
  { value: "newest", label: "Mới nhất" },
  { value: "bestselling", label: "Bán chạy nhất" },
  { value: "price_asc", label: "Giá thấp đến cao" },
  { value: "price_desc", label: "Giá cao đến thấp" }
];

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
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<BookSort>("newest");
  const dispatch = useDispatch();
  const cartCount = useSelector((s: CartState) =>
    s.cart.items.reduce((n, i) => n + i.quantity, 0)
  );

  const handleAddToCart = (book: Book) => {
    const percent = getDiscountPercent(book.price, book.discountPrice);
    dispatch(
      addToCart({
        _id: book._id,
        title: book.title,
        price: percent > 0 ? (book.discountPrice as number) : book.price,
        image: book.thumbnail ?? "",
      })
    );
  };

  const allBooksRef = useRef<HTMLElement>(null);


  const trimmedQuery = query.trim();
  const debouncedQuery = useDebouncedValue(trimmedQuery);
  const searching = trimmedQuery !== debouncedQuery;

  const isFiltering = trimmedQuery !== "" || category !== "all";

  const list = useBooks({
    page,
    limit: PAGE_SIZE,
    search: debouncedQuery || undefined,
    category: category === "all" ? undefined : category,
    sort
  });

  const featuredList = useBooks({ featured: true, limit: 12 }, !isFiltering);
  const bestsellerList = useBooks(
    { sort: "bestselling", limit: 12 },
    !isFiltering
  );

  const categories = useCategories(MAX_CATEGORIES);

  const featured = featuredList.books;
  const bestsellers = bestsellerList.books.filter((b) => b.soldCount > 0);

  const total = list.pagination?.total ?? 0;
  const totalPages = Math.max(list.pagination?.totalPages ?? 1, 1);
  const showLoading = list.loading || searching;

  const heroCovers = (bestsellers.length > 0 ? bestsellers : list.books)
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

  const handleSortChange = (value: string) => {
    const option = SORT_OPTIONS.find((o) => o.value === value);
    if (!option) return;
    setSort(option.value);
    setPage(1);
  };

  const resetFilters = () => {
    setQuery("");
    setCategory("all");
    setPage(1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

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
                  {total > 0
                    ? `${total} đầu sách đang có tại cửa hàng, giao tận nơi.`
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
          {list.error && (
            <div className="notice" role="alert">
              <AlertCircle size={20} aria-hidden />
              <p>{list.error}</p>
              <button type="button" className="btn btn--small" onClick={list.reload}>
                <RefreshCw size={16} aria-hidden /> Thử lại
              </button>
            </div>
          )}

          {!list.error && !isFiltering && (
            <>
              <Shelf title="Sách nổi bật" books={featured} onAddToCart={handleAddToCart} />
              <Shelf title="Bán chạy nhất" books={bestsellers} onAddToCart={handleAddToCart} />
            </>
          )}

          <section className="section" ref={allBooksRef}>
            <div className="section__head">
              <h2>
                {isFiltering
                  ? `Kết quả${showLoading ? "" : ` (${total})`}`
                  : "Tất cả sách"}
              </h2>

              <label className="sort">
                <ArrowUpDown size={16} aria-hidden />
                <span>Sắp xếp theo</span>
                <select
                  value={sort}
                  onChange={(e) => handleSortChange(e.target.value)}
                >
                  {SORT_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {categories.length > 0 && (
              <div className="chips" role="group" aria-label="Lọc theo thể loại">
                {["all", ...categories.map((c) => c.name)].map((c) => (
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

            {showLoading && (
              <div className="grid" aria-busy="true">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="skeleton" />
                ))}
              </div>
            )}

            {!showLoading && !list.error && list.books.length === 0 && (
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

            {!showLoading && list.books.length > 0 && (
              <div className="grid">
                {list.books.map((book) => (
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
