import { useState } from "react";
import { Link } from "react-router-dom";
import { PackageX, Plus, Star } from "lucide-react";
import type { Book } from "../types/book";
import { formatPrice, getDiscountPercent } from "../utils/format";

interface BookCardProps {
  book: Book;
  onAddToCart: (book: Book) => void;
}

const BookCard = ({ book, onAddToCart }: BookCardProps) => {
  const [imgFailed, setImgFailed] = useState(false);

  const percent = getDiscountPercent(book.price, book.discountPrice);
  const finalPrice = percent > 0 ? (book.discountPrice as number) : book.price;
  const outOfStock = book.stock === 0;

  return (
    <article className="book">
      <div className="book__cover">
        <Link
          to={`/books/${book._id}`}
          style={{ display: "block", width: "100%", height: "100%" }}
        >
          {book.thumbnail && !imgFailed ? (
            <img
              src={book.thumbnail}
              alt={`Bìa sách ${book.title}`}
              loading="lazy"
              onError={() => setImgFailed(true)}
            />
          ) : (
            <div className="book__fallback">{book.title}</div>
          )}
        </Link>
        {percent > 0 && <span className="book__badge">-{percent}%</span>}
      </div>

      <h3 className="book__title" title={book.title}>
        <Link
          to={`/books/${book._id}`}
          style={{ color: "inherit", textDecoration: "none" }}
        >
          {book.title}
        </Link>
      </h3>
      <p className="book__authors">
        {book.authors.length > 0 ? book.authors.join(", ") : "Chưa rõ tác giả"}
      </p>

      {book.reviewCount > 0 && (
        <p className="book__rating">
          <Star size={14} fill="currentColor" aria-hidden />
          {book.averageRating.toFixed(1)}
          <span>({book.reviewCount})</span>
        </p>
      )}

      <div className="book__buy">
        <div className="book__price">
          <strong>{formatPrice(finalPrice)}</strong>
          {percent > 0 && <s>{formatPrice(book.price)}</s>}
        </div>

        {outOfStock ? (
          <span className="book__soldout">
            <PackageX size={16} aria-hidden /> Hết hàng
          </span>
        ) : (
          <button
            type="button"
            className="book__add"
            onClick={() => onAddToCart(book)}
            aria-label={`Thêm ${book.title} vào giỏ`}
          >
            <Plus size={18} aria-hidden />
          </button>
        )}
      </div>
    </article>
  );
};

export default BookCard;