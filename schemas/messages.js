const mongoose = require("mongoose");

// Tạo schema cho Messages (tin nhắn)
const messageSchema = new mongoose.Schema(
  {
    // Người gửi tin nhắn (tham chiếu đến user)
    from: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",
      required: [true, "Người gửi là bắt buộc"]
    },

    // Người nhận tin nhắn (tham chiếu đến user)
    to: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",
      required: [true, "Người nhận là bắt buộc"]
    },

    // Nội dung tin nhắn
    messageContent: {
      // Loại nội dung: "text" (văn bản) hoặc "file" (tập tin)
      type: {
        type: String,
        enum: ["text", "file"],
        required: [true, "Loại tin nhắn là bắt buộc"]
      },
      // Nếu type là "text", đây là nội dung tin nhắn
      // Nếu type là "file", đây là đường dẫn tới tập tin
      text: {
        type: String,
        required: [true, "Nội dung tin nhắn là bắt buộc"]
      }
    },

    // Trạng thái xóa (soft delete)
    isDeleted: {
      type: Boolean,
      default: false
    }
  },
  // Tự động thêm createdAt và updatedAt
  { timestamps: true }
);

// Tạo và xuất model Messages
module.exports = mongoose.model("message", messageSchema);
