import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Download, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import Header from "../components/Header";
import { useAuth } from "../hooks/useAuth";
import { getErrorMessage } from "../api/axios";
import {
  createCategory,
  deleteCategory,
  getAdminCategories,
  updateCategory,
  type CategoryItem
} from "../api/categoryApi";
import {
  createBook,
  deleteBook,
  getAdminBooks,
  importGoogleBook,
  searchGoogleBooks,
  updateBook,
  type BookFormPayload,
  type GoogleBookItem
} from "../api/bookApi";
import type { Book } from "../types/book";
import { formatPrice } from "../utils/format";
import "../styles/MainPage.css";
import "../styles/AdminBook.css";

interface BookFormState {
  title: string;
  authorsText: string;
  publisher: string;
  publishedDate: string;
  isbn: string;
  pageCount: string;
  thumbnail: string;
  category: string;
  price: string;
  discountPrice: string;
  stock: string;
  status: "active" | "inactive";
  featured: boolean;
  description: string;
}

const emptyBookForm: BookFormState = {
  title: "",
  authorsText: "",
  publisher: "",
  publishedDate: "",
  isbn: "",
  pageCount: "",
  thumbnail: "",
  category: "",
  price: "",
  discountPrice: "",
  stock: "10",
  status: "active",
  featured: false,
  description: ""
};

const AdminBookPage = () => {
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();

  const [tab, setTab] = useState<"books" | "categories">("books");
  const [books, setBooks] = useState<Book[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [showBookModal, setShowBookModal] = useState(false);
  const [editingBookId, setEditingBookId] = useState<string | null>(null);
  const [bookForm, setBookForm] = useState<BookFormState>(emptyBookForm);
  const [bookFormError, setBookFormError] = useState("");
  const [savingBook, setSavingBook] = useState(false);

  const [showCatModal, setShowCatModal] = useState(false);
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catName, setCatName] = useState("");
  const [catDesc, setCatDesc] = useState("");
  const [catFormError, setCatFormError] = useState("");
  const [savingCat, setSavingCat] = useState(false);

  // State cho Modal nhập sách từ Google Books
  const [showGoogleModal, setShowGoogleModal] = useState(false);
  const [googleQuery, setGoogleQuery] = useState("");
  const [googleResults, setGoogleResults] = useState<GoogleBookItem[]>([]);
  const [googleSearched, setGoogleSearched] = useState(false);
  const [searchingGoogle, setSearchingGoogle] = useState(false);
  const [googleError, setGoogleError] = useState("");
  const [selectedGoogleBook, setSelectedGoogleBook] =
    useState<GoogleBookItem | null>(null);
  const [importPrice, setImportPrice] = useState("");
  const [importDiscountPrice, setImportDiscountPrice] = useState("");
  const [importStock, setImportStock] = useState("10");
  const [importingGoogle, setImportingGoogle] = useState(false);

  const loadData = async (keyword = "") => {
    setLoading(true);
    setError("");
    try {
      const [bookRes, catList] = await Promise.all([
        getAdminBooks({ limit: 100, search: keyword || undefined }),
        getAdminCategories()
      ]);
      setBooks(bookRes.data);
      setCategories(catList);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      loadData();
    } else {
      setLoading(false);
    }
  }, [isAdmin]);

  if (!user || !isAdmin) {
    return (
      <div className="admin-page">
        <Header onHome={() => navigate("/")} />
        <main className="admin-wrap">
          <div className="admin-card admin-empty">
            <p>Bạn cần đăng nhập bằng tài khoản Admin để truy cập trang này.</p>
            <Link
              to="/"
              className="btn-primary-admin"
              style={{ textDecoration: "none" }}
            >
              Về trang chủ
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const existingGoogleIds = new Set(
    books
      .map((b) => (b as Book & { googleBooksId?: string }).googleBooksId)
      .filter((id): id is string => Boolean(id))
  );

  const openCreateBook = () => {
    setEditingBookId(null);
    setBookForm(emptyBookForm);
    setBookFormError("");
    setShowBookModal(true);
  };

  const openEditBook = (book: Book) => {
    const catId =
      book.category && typeof book.category === "object"
        ? book.category._id
        : book.category || "";

    setEditingBookId(book._id);
    setBookForm({
      title: book.title,
      authorsText: book.authors.join(", "),
      publisher: book.publisher || "",
      publishedDate: book.publishedDate || "",
      isbn: book.isbn || "",
      pageCount: book.pageCount ? String(book.pageCount) : "",
      thumbnail: book.thumbnail || "",
      category: catId,
      price: String(book.price),
      discountPrice:
        book.discountPrice !== undefined ? String(book.discountPrice) : "",
      stock: String(book.stock),
      status: book.status,
      featured: book.featured,
      description: book.description || ""
    });
    setBookFormError("");
    setShowBookModal(true);
  };

  const handleSaveBook = async (e: FormEvent) => {
    e.preventDefault();
    const priceNum = Number(bookForm.price);
    const stockNum = Number(bookForm.stock);
    const discountNum = bookForm.discountPrice.trim()
      ? Number(bookForm.discountPrice)
      : undefined;

    if (!bookForm.title.trim()) {
      setBookFormError("Tên sách không được để trống");
      return;
    }
    if (!Number.isFinite(priceNum) || priceNum < 0) {
      setBookFormError("Giá bán không hợp lệ");
      return;
    }
    if (
      discountNum !== undefined &&
      (!Number.isFinite(discountNum) || discountNum < 0 || discountNum > priceNum)
    ) {
      setBookFormError("Giá khuyến mãi phải nhỏ hơn hoặc bằng giá bán");
      return;
    }
    if (!Number.isInteger(stockNum) || stockNum < 0) {
      setBookFormError("Tồn kho phải là số nguyên không âm");
      return;
    }

    const payload: BookFormPayload = {
      title: bookForm.title.trim(),
      authors: bookForm.authorsText
        .split(",")
        .map((a) => a.trim())
        .filter(Boolean),
      publisher: bookForm.publisher.trim() || undefined,
      publishedDate: bookForm.publishedDate.trim() || undefined,
      isbn: bookForm.isbn.trim() || undefined,
      pageCount: bookForm.pageCount ? Number(bookForm.pageCount) : 0,
      thumbnail: bookForm.thumbnail.trim() || undefined,
      category: bookForm.category || null,
      price: priceNum,
      discountPrice: discountNum,
      stock: stockNum,
      status: bookForm.status,
      featured: bookForm.featured,
      description: bookForm.description.trim() || undefined
    };

    setSavingBook(true);
    setBookFormError("");
    try {
      if (editingBookId) {
        await updateBook(editingBookId, payload);
      } else {
        await createBook(payload);
      }
      setShowBookModal(false);
      await loadData(search);
    } catch (err) {
      setBookFormError(getErrorMessage(err));
    } finally {
      setSavingBook(false);
    }
  };

  const handleDeleteBook = async (book: Book) => {
    if (!window.confirm(`Xóa cuốn sách "${book.title}"?`)) return;
    try {
      await deleteBook(book._id);
      await loadData(search);
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  const openGoogleModal = () => {
    setGoogleQuery("");
    setGoogleResults([]);
    setGoogleSearched(false);
    setGoogleError("");
    setSelectedGoogleBook(null);
    setImportPrice("");
    setImportDiscountPrice("");
    setImportStock("10");
    setShowGoogleModal(true);
  };

  const handleGoogleSearch = async (e: FormEvent) => {
    e.preventDefault();
    const keyword = googleQuery.trim();
    if (!keyword) {
      setGoogleError("Vui lòng nhập tên sách, tác giả hoặc mã ISBN cần tìm");
      return;
    }

    setSearchingGoogle(true);
    setGoogleError("");
    setSelectedGoogleBook(null);
    try {
      const results = await searchGoogleBooks(keyword, 12);
      setGoogleResults(results);
      setGoogleSearched(true);
    } catch (err) {
      setGoogleError(getErrorMessage(err));
    } finally {
      setSearchingGoogle(false);
    }
  };

  const handleSelectGoogleBook = (item: GoogleBookItem) => {
    setSelectedGoogleBook(item);
    setImportPrice("");
    setImportDiscountPrice("");
    setImportStock("10");
    setGoogleError("");
  };

  const handleImportGoogleBook = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedGoogleBook) return;

    const priceNum = Number(importPrice);
    const stockNum = Number(importStock);
    const discountNum = importDiscountPrice.trim()
      ? Number(importDiscountPrice)
      : undefined;

    if (!importPrice.trim() || !Number.isFinite(priceNum) || priceNum < 0) {
      setGoogleError("Giá bán không hợp lệ");
      return;
    }
    if (
      discountNum !== undefined &&
      (!Number.isFinite(discountNum) || discountNum < 0 || discountNum > priceNum)
    ) {
      setGoogleError("Giá khuyến mãi phải nhỏ hơn hoặc bằng giá gốc");
      return;
    }
    if (!Number.isInteger(stockNum) || stockNum < 0) {
      setGoogleError("Tồn kho phải là số nguyên không âm");
      return;
    }

    setImportingGoogle(true);
    setGoogleError("");
    try {
      await importGoogleBook(selectedGoogleBook.googleBooksId, {
        price: priceNum,
        discountPrice: discountNum,
        stock: stockNum
      });
      setShowGoogleModal(false);
      await loadData(search);
    } catch (err) {
      setGoogleError(getErrorMessage(err));
    } finally {
      setImportingGoogle(false);
    }
  };

  const openCreateCat = () => {
    setEditingCatId(null);
    setCatName("");
    setCatDesc("");
    setCatFormError("");
    setShowCatModal(true);
  };

  const openEditCat = (cat: CategoryItem) => {
    setEditingCatId(cat._id);
    setCatName(cat.name);
    setCatDesc(cat.description || "");
    setCatFormError("");
    setShowCatModal(true);
  };

  const handleSaveCat = async (e: FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) {
      setCatFormError("Tên danh mục không được để trống");
      return;
    }

    setSavingCat(true);
    setCatFormError("");
    try {
      if (editingCatId) {
        await updateCategory(editingCatId, {
          name: catName.trim(),
          description: catDesc.trim()
        });
      } else {
        await createCategory({
          name: catName.trim(),
          description: catDesc.trim()
        });
      }
      setShowCatModal(false);
      await loadData(search);
    } catch (err) {
      setCatFormError(getErrorMessage(err));
    } finally {
      setSavingCat(false);
    }
  };

  const handleDeleteCat = async (cat: CategoryItem) => {
    if (!window.confirm(`Xóa danh mục "${cat.name}"?`)) return;
    try {
      await deleteCategory(cat._id);
      await loadData(search);
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    loadData(search);
  };

  return (
    <div className="admin-page">
      <Header onHome={() => navigate("/")} />

      <main className="admin-wrap">
        <div className="admin-top">
          <h1>Quản trị Cửa hàng sách</h1>
          <Link
            to="/admin/orders"
            className="btn-secondary-admin"
            style={{ textDecoration: "none" }}
          >
            Quản lý đơn hàng
          </Link>
        </div>

        <div className="admin-tabs">
          <button
            type="button"
            className={tab === "books" ? "admin-tab active" : "admin-tab"}
            onClick={() => setTab("books")}
          >
            Quản lý Sách ({books.length})
          </button>
          <button
            type="button"
            className={tab === "categories" ? "admin-tab active" : "admin-tab"}
            onClick={() => setTab("categories")}
          >
            Quản lý Danh mục ({categories.length})
          </button>
        </div>

        {error && <div className="admin-error">{error}</div>}

        {tab === "books" ? (
          <section className="admin-card">
            <div className="admin-toolbar">
              <form className="admin-search" onSubmit={handleSearchSubmit}>
                <Search size={16} color="#6b7280" />
                <input
                  type="text"
                  placeholder="Tìm sách theo tên, tác giả..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </form>

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="btn-secondary-admin"
                  onClick={openGoogleModal}
                  style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
                >
                  <Download size={16} /> Nhập từ Google Books
                </button>
                <button
                  type="button"
                  className="btn-primary-admin"
                  onClick={openCreateBook}
                >
                  <Plus size={16} /> Thêm sách mới
                </button>
              </div>
            </div>

            {loading ? (
              <p className="admin-empty">Đang tải dữ liệu...</p>
            ) : books.length === 0 ? (
              <p className="admin-empty">Chưa có cuốn sách nào.</p>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Sách</th>
                      <th>Danh mục</th>
                      <th>Giá bán</th>
                      <th>Tồn kho</th>
                      <th>Trạng thái</th>
                      <th>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {books.map((book) => {
                      const catLabel =
                        book.category && typeof book.category === "object"
                          ? book.category.name
                          : book.categories?.[0] || "Chưa gán";

                      return (
                        <tr key={book._id}>
                          <td>
                            <div className="admin-book-cell">
                              {book.thumbnail ? (
                                <img
                                  src={book.thumbnail}
                                  alt={book.title}
                                  className="admin-book-thumb"
                                />
                              ) : (
                                <div className="admin-book-thumb" />
                              )}
                              <div>
                                <div className="admin-book-title">
                                  {book.title}
                                </div>
                                <div className="admin-book-sub">
                                  {book.authors.join(", ") || "Chưa rõ tác giả"}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td>{catLabel}</td>
                          <td>
                            <div>{formatPrice(book.discountPrice ?? book.price)}</div>
                            {book.discountPrice !== undefined &&
                              book.discountPrice < book.price && (
                                <div
                                  className="admin-book-sub"
                                  style={{ textDecoration: "line-through" }}
                                >
                                  {formatPrice(book.price)}
                                </div>
                              )}
                          </td>
                          <td>{book.stock}</td>
                          <td>
                            <span className={`status-pill ${book.status}`}>
                              {book.status === "active" ? "Đang bán" : "Đang ẩn"}
                            </span>
                          </td>
                          <td>
                            <div className="admin-actions">
                              <button
                                type="button"
                                className="admin-icon-btn"
                                onClick={() => openEditBook(book)}
                              >
                                <Pencil size={13} /> Sửa
                              </button>
                              <button
                                type="button"
                                className="admin-icon-btn danger"
                                onClick={() => handleDeleteBook(book)}
                              >
                                <Trash2 size={13} /> Xóa
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        ) : (
          <section className="admin-card">
            <div className="admin-toolbar">
              <div style={{ color: "#4b5563", fontSize: 14 }}>
                Danh sách danh mục dùng để phân loại sách
              </div>
              <button
                type="button"
                className="btn-primary-admin"
                onClick={openCreateCat}
              >
                <Plus size={16} /> Thêm danh mục
              </button>
            </div>

            {loading ? (
              <p className="admin-empty">Đang tải dữ liệu...</p>
            ) : categories.length === 0 ? (
              <p className="admin-empty">Chưa có danh mục nào.</p>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Tên danh mục</th>
                      <th>Slug</th>
                      <th>Số sách</th>
                      <th>Mô tả</th>
                      <th>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categories.map((cat) => (
                      <tr key={cat._id}>
                        <td>
                          <strong>{cat.name}</strong>
                        </td>
                        <td>{cat.slug}</td>
                        <td>{cat.bookCount ?? 0}</td>
                        <td>{cat.description || "-"}</td>
                        <td>
                          <div className="admin-actions">
                            <button
                              type="button"
                              className="admin-icon-btn"
                              onClick={() => openEditCat(cat)}
                            >
                              <Pencil size={13} /> Sửa
                            </button>
                            <button
                              type="button"
                              className="admin-icon-btn danger"
                              onClick={() => handleDeleteCat(cat)}
                            >
                              <Trash2 size={13} /> Xóa
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </main>

      {showBookModal && (
        <div className="admin-modal-overlay">
          <div className="admin-modal">
            <div className="admin-modal-head">
              <h2>{editingBookId ? "Cập nhật sách" : "Thêm sách mới"}</h2>
              <button
                type="button"
                className="admin-close-btn"
                onClick={() => setShowBookModal(false)}
              >
                <X size={20} />
              </button>
            </div>

            {bookFormError && <div className="admin-error">{bookFormError}</div>}

            <form onSubmit={handleSaveBook}>
              <div className="admin-form-grid">
                <label className="admin-field full">
                  Tên sách *
                  <input
                    required
                    value={bookForm.title}
                    onChange={(e) =>
                      setBookForm({ ...bookForm, title: e.target.value })
                    }
                  />
                </label>

                <label className="admin-field">
                  Tác giả (cách nhau dấu phẩy)
                  <input
                    value={bookForm.authorsText}
                    onChange={(e) =>
                      setBookForm({ ...bookForm, authorsText: e.target.value })
                    }
                    placeholder="VD: Nguyễn Nhật Ánh"
                  />
                </label>

                <label className="admin-field">
                  Nhà xuất bản
                  <input
                    value={bookForm.publisher}
                    onChange={(e) =>
                      setBookForm({ ...bookForm, publisher: e.target.value })
                    }
                    placeholder="VD: NXB Kim Đồng, IPM"
                  />
                </label>

                <label className="admin-field">
                  Danh mục
                  <select
                    value={bookForm.category}
                    onChange={(e) =>
                      setBookForm({ ...bookForm, category: e.target.value })
                    }
                  >
                    <option value="">-- Chưa chọn --</option>
                    {categories.map((cat) => (
                      <option key={cat._id} value={cat._id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="admin-field">
                  Trạng thái
                  <select
                    value={bookForm.status}
                    onChange={(e) =>
                      setBookForm({
                        ...bookForm,
                        status: e.target.value as "active" | "inactive"
                      })
                    }
                  >
                    <option value="active">Đang bán</option>
                    <option value="inactive">Đang ẩn</option>
                  </select>
                </label>

                <label className="admin-field">
                  Giá gốc (VNĐ) *
                  <input
                    type="number"
                    min={0}
                    required
                    value={bookForm.price}
                    onChange={(e) =>
                      setBookForm({ ...bookForm, price: e.target.value })
                    }
                  />
                </label>

                <label className="admin-field">
                  Giá khuyến mãi (VNĐ)
                  <input
                    type="number"
                    min={0}
                    value={bookForm.discountPrice}
                    onChange={(e) =>
                      setBookForm({
                        ...bookForm,
                        discountPrice: e.target.value
                      })
                    }
                  />
                </label>

                <label className="admin-field">
                  Tồn kho *
                  <input
                    type="number"
                    min={0}
                    required
                    value={bookForm.stock}
                    onChange={(e) =>
                      setBookForm({ ...bookForm, stock: e.target.value })
                    }
                  />
                </label>

                <label className="admin-field">
                  Số trang
                  <input
                    type="number"
                    min={0}
                    value={bookForm.pageCount}
                    onChange={(e) =>
                      setBookForm({ ...bookForm, pageCount: e.target.value })
                    }
                  />
                </label>

                <label className="admin-field">
                  Năm xuất bản
                  <input
                    value={bookForm.publishedDate}
                    onChange={(e) =>
                      setBookForm({
                        ...bookForm,
                        publishedDate: e.target.value
                      })
                    }
                    placeholder="VD: 2025"
                  />
                </label>

                <label className="admin-field">
                  Mã ISBN
                  <input
                    value={bookForm.isbn}
                    onChange={(e) =>
                      setBookForm({ ...bookForm, isbn: e.target.value })
                    }
                  />
                </label>

                <label className="admin-field full">
                  Link ảnh bìa
                  <input
                    value={bookForm.thumbnail}
                    onChange={(e) =>
                      setBookForm({ ...bookForm, thumbnail: e.target.value })
                    }
                    placeholder="https://..."
                  />
                </label>

                <label className="admin-field full">
                  Mô tả sách
                  <textarea
                    rows={3}
                    value={bookForm.description}
                    onChange={(e) =>
                      setBookForm({ ...bookForm, description: e.target.value })
                    }
                  />
                </label>

                <label className="admin-checkbox full">
                  <input
                    type="checkbox"
                    checked={bookForm.featured}
                    onChange={(e) =>
                      setBookForm({ ...bookForm, featured: e.target.checked })
                    }
                  />
                  Hiển thị ở mục sách nổi bật
                </label>
              </div>

              <div className="admin-modal-foot">
                <button
                  type="button"
                  className="btn-secondary-admin"
                  onClick={() => setShowBookModal(false)}
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="btn-primary-admin"
                  disabled={savingBook}
                >
                  {savingBook
                    ? "Đang lưu..."
                    : editingBookId
                      ? "Cập nhật"
                      : "Thêm sách"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showGoogleModal && (
        <div className="admin-modal-overlay">
          <div className="admin-modal" style={{ maxWidth: 680 }}>
            <div className="admin-modal-head">
              <h2>Nhập sách từ Google Books</h2>
              <button
                type="button"
                className="admin-close-btn"
                onClick={() => setShowGoogleModal(false)}
              >
                <X size={20} />
              </button>
            </div>

            {googleError && <div className="admin-error">{googleError}</div>}

            {!selectedGoogleBook ? (
              <div>
                <form
                  onSubmit={handleGoogleSearch}
                  style={{ display: "flex", gap: 8, marginBottom: 14 }}
                >
                  <div className="admin-search" style={{ flex: 1 }}>
                    <Search size={16} color="#6b7280" />
                    <input
                      type="text"
                      placeholder="Nhập tên sách, tác giả hoặc ISBN (VD: Clean Code, Harry Potter)..."
                      value={googleQuery}
                      onChange={(e) => setGoogleQuery(e.target.value)}
                    />
                  </div>
                  <button
                    type="submit"
                    className="btn-primary-admin"
                    disabled={searchingGoogle}
                  >
                    {searchingGoogle ? "Đang tìm..." : "Tìm kiếm"}
                  </button>
                </form>

                {searchingGoogle ? (
                  <p className="admin-empty">
                    Đang tra cứu trên Google Books...
                  </p>
                ) : googleResults.length === 0 ? (
                  <p className="admin-empty">
                    {googleSearched
                      ? "Không tìm thấy cuốn sách nào phù hợp trên Google Books."
                      : "Nhập từ khóa để tìm kiếm và nhập nhanh sách vào cửa hàng."}
                  </p>
                ) : (
                  <div
                    style={{
                      maxHeight: 400,
                      overflowY: "auto",
                      display: "flex",
                      flexDirection: "column",
                      gap: 10
                    }}
                  >
                    {googleResults.map((item) => {
                      const alreadyImported = existingGoogleIds.has(
                        item.googleBooksId
                      );

                      return (
                        <div
                          key={item.googleBooksId}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: 12,
                            padding: 10,
                            border: "1px solid #e5e7eb",
                            borderRadius: 8
                          }}
                        >
                          <div className="admin-book-cell" style={{ flex: 1 }}>
                            {item.thumbnail ? (
                              <img
                                src={item.thumbnail}
                                alt={item.title}
                                className="admin-book-thumb"
                              />
                            ) : (
                              <div className="admin-book-thumb" />
                            )}
                            <div>
                              <div className="admin-book-title">
                                {item.title}
                              </div>
                              <div className="admin-book-sub">
                                {item.authors.join(", ") || "Chưa rõ tác giả"}
                                {item.publishedDate
                                  ? ` · ${item.publishedDate}`
                                  : ""}
                              </div>
                              {item.isbn && (
                                <div className="admin-book-sub">
                                  ISBN: {item.isbn}
                                </div>
                              )}
                            </div>
                          </div>

                          <button
                            type="button"
                            className={
                              alreadyImported
                                ? "btn-secondary-admin"
                                : "btn-primary-admin"
                            }
                            disabled={alreadyImported}
                            onClick={() => handleSelectGoogleBook(item)}
                            style={{ whiteSpace: "nowrap" }}
                          >
                            {alreadyImported ? "Đã có trong kho" : "Chọn nhập"}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <form onSubmit={handleImportGoogleBook}>
                <div
                  style={{
                    display: "flex",
                    gap: 12,
                    padding: 12,
                    marginBottom: 14,
                    background: "#f9fafb",
                    border: "1px solid #e5e7eb",
                    borderRadius: 8
                  }}
                >
                  {selectedGoogleBook.thumbnail ? (
                    <img
                      src={selectedGoogleBook.thumbnail}
                      alt={selectedGoogleBook.title}
                      className="admin-book-thumb"
                      style={{ width: 56, height: 80 }}
                    />
                  ) : (
                    <div
                      className="admin-book-thumb"
                      style={{ width: 56, height: 80 }}
                    />
                  )}
                  <div style={{ flex: 1 }}>
                    <div className="admin-book-title">
                      {selectedGoogleBook.title}
                    </div>
                    <div className="admin-book-sub">
                      Tác giả:{" "}
                      {selectedGoogleBook.authors.join(", ") || "Chưa rõ"}
                    </div>
                    {selectedGoogleBook.publisher && (
                      <div className="admin-book-sub">
                        NXB: {selectedGoogleBook.publisher}
                        {selectedGoogleBook.publishedDate
                          ? ` (${selectedGoogleBook.publishedDate})`
                          : ""}
                      </div>
                    )}
                    {selectedGoogleBook.isbn && (
                      <div className="admin-book-sub">
                        ISBN: {selectedGoogleBook.isbn}
                      </div>
                    )}
                  </div>
                </div>

                <div className="admin-form-grid">
                  <label className="admin-field">
                    Giá gốc (VNĐ) *
                    <input
                      type="number"
                      min={0}
                      required
                      placeholder="VD: 150000"
                      value={importPrice}
                      onChange={(e) => setImportPrice(e.target.value)}
                    />
                  </label>

                  <label className="admin-field">
                    Giá khuyến mãi (VNĐ)
                    <input
                      type="number"
                      min={0}
                      placeholder="Để trống nếu không giảm"
                      value={importDiscountPrice}
                      onChange={(e) => setImportDiscountPrice(e.target.value)}
                    />
                  </label>

                  <label className="admin-field full">
                    Số lượng tồn kho *
                    <input
                      type="number"
                      min={0}
                      required
                      value={importStock}
                      onChange={(e) => setImportStock(e.target.value)}
                    />
                  </label>
                </div>

                <div className="admin-modal-foot">
                  <button
                    type="button"
                    className="btn-secondary-admin"
                    onClick={() => {
                      setSelectedGoogleBook(null);
                      setGoogleError("");
                    }}
                  >
                    Quay lại danh sách
                  </button>
                  <button
                    type="submit"
                    className="btn-primary-admin"
                    disabled={importingGoogle}
                  >
                    {importingGoogle ? "Đang nhập..." : "Nhập vào kho"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {showCatModal && (
        <div className="admin-modal-overlay">
          <div className="admin-modal" style={{ maxWidth: 460 }}>
            <div className="admin-modal-head">
              <h2>{editingCatId ? "Cập nhật danh mục" : "Thêm danh mục mới"}</h2>
              <button
                type="button"
                className="admin-close-btn"
                onClick={() => setShowCatModal(false)}
              >
                <X size={20} />
              </button>
            </div>

            {catFormError && <div className="admin-error">{catFormError}</div>}

            <form onSubmit={handleSaveCat}>
              <div className="admin-form-grid">
                <label className="admin-field full">
                  Tên danh mục *
                  <input
                    required
                    value={catName}
                    onChange={(e) => setCatName(e.target.value)}
                    placeholder="VD: Manga - Comic, Light Novel..."
                  />
                </label>

                <label className="admin-field full">
                  Mô tả
                  <textarea
                    rows={3}
                    value={catDesc}
                    onChange={(e) => setCatDesc(e.target.value)}
                  />
                </label>
              </div>

              <div className="admin-modal-foot">
                <button
                  type="button"
                  className="btn-secondary-admin"
                  onClick={() => setShowCatModal(false)}
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="btn-primary-admin"
                  disabled={savingCat}
                >
                  {savingCat
                    ? "Đang lưu..."
                    : editingCatId
                      ? "Cập nhật"
                      : "Thêm mới"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminBookPage;