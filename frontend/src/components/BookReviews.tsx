import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Pencil, Star, Trash2 } from "lucide-react";
import {
  createBookReview,
  deleteBookReview,
  getBookReviews,
  updateBookReview,
  type BookReview
} from "../api/reviewApi";
import { getErrorMessage } from "../api/axios";
import { useAuth } from "../hooks/useAuth";

interface BookReviewsProps {
  bookId: string;
  onRatingChange: () => void;
}

const BookReviews = ({ bookId, onRatingChange }: BookReviewsProps) => {
  const { user, isAdmin } = useAuth();
  const currentUserId =
    (user as { _id?: string; id?: string } | null)?._id ??
    (user as { id?: string } | null)?.id;

  const [reviews, setReviews] = useState<BookReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editRating, setEditRating] = useState(5);
  const [editComment, setEditComment] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");

    getBookReviews(bookId, controller.signal)
      .then((data) => setReviews(data))
      .catch((err) => {
        if (controller.signal.aborted) return;
        setError(getErrorMessage(err));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [bookId]);

  const myReview = currentUserId
    ? reviews.find((r) => r.user?._id === currentUserId)
    : undefined;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) {
      setFormError("Vui lòng nhập nội dung đánh giá");
      return;
    }

    setSubmitting(true);
    setFormError("");
    try {
      const created = await createBookReview(bookId, {
        rating,
        comment: comment.trim()
      });
      setReviews((prev) => [created, ...prev]);
      setComment("");
      setRating(5);
      onRatingChange();
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (review: BookReview) => {
    setEditingId(review._id);
    setEditRating(review.rating);
    setEditComment(review.comment);
    setFormError("");
  };

  const handleUpdate = async (reviewId: string) => {
    if (!editComment.trim()) {
      setFormError("Nội dung đánh giá không được để trống");
      return;
    }

    setSubmitting(true);
    setFormError("");
    try {
      const updated = await updateBookReview(bookId, reviewId, {
        rating: editRating,
        comment: editComment.trim()
      });
      setReviews((prev) =>
        prev.map((item) => (item._id === reviewId ? updated : item))
      );
      setEditingId(null);
      onRatingChange();
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (reviewId: string) => {
    if (!window.confirm("Bạn có chắc muốn xóa đánh giá này?")) return;

    try {
      await deleteBookReview(bookId, reviewId);
      setReviews((prev) => prev.filter((item) => item._id !== reviewId));
      onRatingChange();
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  const renderStarPicker = (value: number, onChange: (v: number) => void) => (
    <div className="review-star-picker">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          className={star <= value ? "star-btn active" : "star-btn"}
          onClick={() => onChange(star)}
        >
          <Star size={20} fill={star <= value ? "currentColor" : "none"} />
        </button>
      ))}
      <span className="review-star-label">{value}/5 sao</span>
    </div>
  );

  return (
    <section className="book-section">
      <h2>Đánh giá sản phẩm ({reviews.length})</h2>

      {!user ? (
        <p className="review-login-note">
          Vui lòng <Link to="/login">đăng nhập</Link> để viết đánh giá cho cuốn
          sách này.
        </p>
      ) : myReview ? (
        <p className="review-login-note">
          Bạn đã đánh giá cuốn sách này. Bạn có thể sửa hoặc xóa đánh giá của
          mình ở danh sách bên dưới.
        </p>
      ) : (
        <form className="review-form" onSubmit={handleSubmit}>
          <div className="review-form-row">
            <span>Đánh giá của bạn:</span>
            {renderStarPicker(rating, setRating)}
          </div>
          <textarea
            rows={3}
            placeholder="Chia sẻ cảm nhận của bạn về cuốn sách..."
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            maxLength={1000}
          />
          {formError && <p className="review-error">{formError}</p>}
          <button
            type="submit"
            className="btn-review-submit"
            disabled={submitting}
          >
            {submitting ? "Đang gửi..." : "Gửi đánh giá"}
          </button>
        </form>
      )}

      {loading && <p className="review-empty">Đang tải đánh giá...</p>}
      {!loading && error && <p className="review-error">{error}</p>}
      {!loading && !error && reviews.length === 0 && (
        <p className="review-empty">
          Chưa có đánh giá nào. Hãy là người đầu tiên nhận xét cuốn sách này.
        </p>
      )}

      <div className="review-list">
        {reviews.map((review) => {
          const isOwner = currentUserId && review.user?._id === currentUserId;
          const isEditing = editingId === review._id;

          return (
            <div key={review._id} className="review-item">
              <div className="review-item-head">
                <div>
                  <strong>{review.user?.name || "Người dùng"}</strong>
                  <span className="review-date">
                    {new Date(review.createdAt).toLocaleDateString("vi-VN")}
                  </span>
                </div>

                {(isOwner || isAdmin) && !isEditing && (
                  <div className="review-item-actions">
                    {isOwner && (
                      <button
                        type="button"
                        className="review-action-btn"
                        onClick={() => startEdit(review)}
                      >
                        <Pencil size={14} /> Sửa
                      </button>
                    )}
                    <button
                      type="button"
                      className="review-action-btn danger"
                      onClick={() => handleDelete(review._id)}
                    >
                      <Trash2 size={14} /> Xóa
                    </button>
                  </div>
                )}
              </div>

              {isEditing ? (
                <div className="review-edit-box">
                  {renderStarPicker(editRating, setEditRating)}
                  <textarea
                    rows={3}
                    value={editComment}
                    onChange={(e) => setEditComment(e.target.value)}
                    maxLength={1000}
                  />
                  {formError && <p className="review-error">{formError}</p>}
                  <div className="review-edit-actions">
                    <button
                      type="button"
                      className="btn-review-submit"
                      disabled={submitting}
                      onClick={() => handleUpdate(review._id)}
                    >
                      Lưu
                    </button>
                    <button
                      type="button"
                      className="btn-review-cancel"
                      onClick={() => setEditingId(null)}
                    >
                      Hủy
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="review-stars-display">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        size={14}
                        fill={star <= review.rating ? "currentColor" : "none"}
                      />
                    ))}
                  </div>
                  <p className="review-comment">{review.comment}</p>
                </>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default BookReviews;