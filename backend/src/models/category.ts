import mongoose, { Schema, Document } from "mongoose";

export interface ICategory extends Document {
  name: string;
  slug: string;
  description?: string;
}

// Hàm chuyển tên tiếng Việt có dấu thành URL thân thiện (slug)
// VD: "Truyện Tranh - Manga" -> "truyen-tranh-manga"
const toSlug = (text: string): string => {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
};

const categorySchema = new Schema<ICategory>(
  {
    name: {
      type: String,
      required: [true, "Tên danh mục không được để trống"],
      unique: true,
      trim: true,
      maxlength: [100, "Tên danh mục tối đa 100 ký tự"]
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    description: {
      type: String,
      default: "",
      trim: true
    }
  },
  {
    timestamps: true
  }
);

// Tự động tạo hoặc cập nhật slug trước khi Mongoose chạy kiểm tra (validate)
categorySchema.pre("validate", function () {
  if (this.name && (!this.slug || this.isModified("name"))) {
    this.slug = toSlug(this.name);
  }
});

const Category = mongoose.model<ICategory>("Category", categorySchema);

export default Category;