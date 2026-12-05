import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  ArrowLeft,
  Check,
  Minus,
  PackageX,
  Plus,
  ShoppingCart,
  Star
} from "lucide-react";
import Header from "../components/Header";
import BookReviews from "../components/BookReviews";
import { getBookById } from "../api/bookApi";
import { getErrorMessage } from "../api/axios";
import type { Book } from "../types/book";
import { formatPrice, getDiscountPercent } from "../utils/format";
import { addToCart } from "../redux/cartSlice";
import "../styles/MainPage.css";
import "../styles/BookDetail.css";

interface CartItem {
  _id: string;
  quantity: number;
}

interface RootState {
  cart?: {
    items?: CartItem[];
  };
}

const BookDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const cartItems = useSelector((state: RootState) => state.cart?.items ?? []);
  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const [book, setBook] = useState<Book | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [imgFailed, setImgFailed] = useState(false);
  const [addedMsg, setAddedMsg] = useState(false);

  useEffect(() => {
    if (!id) {
      setError("Không tìm thấy mã sách");
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError("");
    setImgFailed(false);
    setQuantity(1);

    getBookById(id, controller.signal)
      .then((data) => {
        setBook(data);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setError(getErrorMessage(err));
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [id]);

  const percent = book ? getDiscountPercent(book.price, book.discountPrice) : 0;
  const finalPrice = book
    ? percent > 0
      ? (book.discountPrice as number)
      : book.price
    : 0;

  const categoryName =
    book?.category && typeof book.category === "object"
      ? book.category.name
      : book?.categories?.[0] || "Chưa phân loại";

  const refreshBook = () => {
    if (!id) return;
    getBookById(id)
      .then((data) => setBook(data))
      .catch(() => {});
  };

  const handleChangeQty = (nextQty: number) => {
    if (!book) return;
    if (nextQty < 1) {
      setQuantity(1);
      return;
    }
    if (nextQty > book.stock) {
      setQuantity(book.stock);
      return;
    }
    setQuantity(nextQty);
  };

  const handleAddToCart = (goToCart = false) => {
    if (!book || book.stock <= 0) return;

    const alreadyInCart = cartItems.some((item) => item._id === book._id);

    if (!goToCart || !alreadyInCart) {
      const payload = {
        ...book,
        price: finalPrice,
        image: book.thumbnail ?? ""
      };

      for (let i = 0; i < quantity; i++) {
        dispatch(addToCart(payload));
      }
    }

    if (goToCart) {
      navigate("/cart");
      return;
    }

    setAddedMsg(true);
    setTimeout(() => setAddedMsg(false), 2000);
  };

  return (
    <div className="book-detail-page">
      <Header onHome={() => navigate("/")} cartCount={cartCount} />

      <main className="book-detail-wrap">
        <div className="book-breadcrumb">
          <Link to="/">Trang chủ</Link>
          <span>/</span>
          <span>{categoryName}</span>
          {book && (
            <>
              <span>/</span>
              <span>{book.title}</span>
            </>
          )}
        </div>

        {loading && (
          <div className="book-state-box">Đang tải thông tin sách...</div>
        )}

        {!loading && error && (
          <div className="book-state-box">
            <p>{error}</p>
            <Link to="/" className="book-back-btn">
              <ArrowLeft size={16} /> Quay lại trang chủ
            </Link>
          </div>
        )}

        {!loading && !error && book && (
          <>
            <section className="book-detail-card">
              <div className="book-detail-cover">
                {book.thumbnail && !imgFailed ? (
                  <img
                    src={book.thumbnail}
                    alt={book.title}
                    onError={() => setImgFailed(true)}
                  />
                ) : (
                  <div className="book-detail-fallback">{book.title}</div>
                )}
                {percent > 0 && (
                  <span className="book-detail-discount">-{percent}%</span>
                )}
              </div>

              <div className="book-detail-info">
                <h1>{book.title}</h1>

                <div className="book-detail-meta">
                  <div>
                    Tác giả:{" "}
                    <strong>
                      {book.authors.length > 0
                        ? book.authors.join(", ")
                        : "Đang cập nhật"}
                    </strong>
                  </div>
                  <div>
                    Nhà xuất bản:{" "}
                    <strong>{book.publisher || "Đang cập nhật"}</strong>
                  </div>
                  <div>
                    Danh mục: <strong>{categoryName}</strong>
                  </div>
                  <div>
                    Đã bán: <strong>{book.soldCount}</strong>
                  </div>
                </div>

                <div className="book-detail-rating">
                  <span className="book-detail-stars">
                    <Star size={16} fill="currentColor" />
                    {book.averageRating > 0
                      ? book.averageRating.toFixed(1)
                      : "0.0"}
                  </span>
                  <span>({book.reviewCount} đánh giá)</span>
                </div>

                <div className="book-detail-price-box">
                  <span className="book-detail-price">
                    {formatPrice(finalPrice)}
                  </span>
                  {percent > 0 && (
                    <span className="book-detail-old-price">
                      {formatPrice(book.price)}
                    </span>
                  )}
                </div>

                {book.stock > 0 ? (
                  <p className="book-detail-stock">
                    Còn hàng ({book.stock} cuốn)
                  </p>
                ) : (
                  <p className="book-detail-stock out">
                    <PackageX size={16} /> Tạm hết hàng
                  </p>
                )}

                {book.stock > 0 && (
                  <div className="book-qty-row">
                    <span>Số lượng:</span>
                    <div className="book-qty-control">
                      <button
                        type="button"
                        onClick={() => handleChangeQty(quantity - 1)}
                        disabled={quantity <= 1}
                      >
                        <Minus size={15} />
                      </button>
                      <input
                        type="number"
                        min={1}
                        max={book.stock}
                        value={quantity}
                        onChange={(e) =>
                          handleChangeQty(Number(e.target.value) || 1)
                        }
                      />
                      <button
                        type="button"
                        onClick={() => handleChangeQty(quantity + 1)}
                        disabled={quantity >= book.stock}
                      >
                        <Plus size={15} />
                      </button>
                    </div>
                  </div>
                )}

                <div className="book-detail-actions">
                  <button
                    type="button"
                    className="btn-cart-outline"
                    disabled={book.stock <= 0}
                    onClick={() => handleAddToCart(false)}
                  >
                    <ShoppingCart size={18} /> Thêm vào giỏ hàng
                  </button>
                  <button
                    type="button"
                    className="btn-buy-now"
                    disabled={book.stock <= 0}
                    onClick={() => handleAddToCart(true)}
                  >
                    Mua ngay
                  </button>
                </div>

                {addedMsg && (
                  <p className="book-added-msg">
                    <Check size={16} /> Đã thêm {quantity} cuốn vào giỏ hàng
                  </p>
                )}
              </div>
            </section>

            <section className="book-section">
              <h2>Thông tin chi tiết</h2>
              <table className="book-specs-table">
                <tbody>
                  <tr>
                    <th>Tác giả</th>
                    <td>
                      {book.authors.length > 0
                        ? book.authors.join(", ")
                        : "Đang cập nhật"}
                    </td>
                  </tr>
                  <tr>
                    <th>Nhà xuất bản</th>
                    <td>{book.publisher || "Đang cập nhật"}</td>
                  </tr>
                  <tr>
                    <th>Năm xuất bản</th>
                    <td>{book.publishedDate || "Đang cập nhật"}</td>
                  </tr>
                  <tr>
                    <th>Số trang</th>
                    <td>{book.pageCount > 0 ? book.pageCount : "Đang cập nhật"}</td>
                  </tr>
                  <tr>
                    <th>Ngôn ngữ</th>
                    <td>{book.language || "Tiếng Việt"}</td>
                  </tr>
                  <tr>
                    <th>Mã ISBN</th>
                    <td>{book.isbn || "Đang cập nhật"}</td>
                  </tr>
                  <tr>
                    <th>Danh mục</th>
                    <td>{categoryName}</td>
                  </tr>
                </tbody>
              </table>
            </section>

            <section className="book-section">
              <h2>Giới thiệu nội dung</h2>
              <div className="book-description">
                {book.description || "Chưa có mô tả cho cuốn sách này."}
              </div>
            </section>
            <BookReviews bookId={book._id} onRatingChange={refreshBook} />
          </>
        )}
      </main>
    </div>
  );
};

export default BookDetailPage;