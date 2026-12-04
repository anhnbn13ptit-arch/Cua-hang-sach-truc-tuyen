import mongoose, { Schema, Document, Types } from "mongoose";

export interface IReview extends Document {
  book: Types.ObjectId;
  user: Types.ObjectId;
  rating: number;
  comment: string;
}

const reviewSchema = new Schema<IReview>(
  {
    book: {
      type: Schema.Types.ObjectId,
      ref: "Book",
      required: [true, "Đánh giá phải thuộc về một cuốn sách"]
    },
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Đánh giá phải có thông tin người dùng"]
    },
    rating: {
      type: Number,
      required: [true, "Vui lòng chọn số sao từ 1 đến 5"],
      min: [1, "Số sao tối thiểu là 1"],
      max: [5, "Số sao tối đa là 5"]
    },
    comment: {
      type: String,
      required: [true, "Nội dung đánh giá không được để trống"],
      trim: true,
      maxlength: [1000, "Nội dung đánh giá tối đa 1000 ký tự"]
    }
  },
  {
    timestamps: true
  }
);

// Ràng buộc kết hợp (Compound Unique Index):
// Mỗi người dùng chỉ được đánh giá tối đa 1 lần cho cùng 1 cuốn sách
reviewSchema.index({ book: 1, user: 1 }, { unique: true });

const Review = mongoose.model<IReview>("Review", reviewSchema);

export default Review;