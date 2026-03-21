const mongoose = require('mongoose');

/**
 * SCHEMA: Inventory (Kho hàng)
 *
 * Mỗi Inventory tương ứng với một Product duy nhất (quan hệ 1-1).
 * Inventory được tạo tự động khi Product được tạo (thông qua hook post('save') trong product.model.js).
 *
 * Các trường quan trọng:
 * - stock:     Tổng số lượng hàng trong kho (bao gồm cả phần đã đặt giữ)
 * - reserved:  Số lượng hàng đang được giữ (đã đặt nhưng chưa giao)
 * - soldCount: Tổng số lượng hàng đã bán thành công (chỉ tăng, không giảm)
 *
 * Công thức:
 * → Số hàng có thể đặt thêm (available) = stock - reserved
 */
const inventorySchema = new mongoose.Schema(
  {
    /**
     * Liên kết với sản phẩm (Product)
     * - ObjectId tham chiếu đến collection 'products'
     * - required: bắt buộc phải có
     * - unique: mỗi sản phẩm chỉ có DUY NHẤT 1 inventory
     */
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',           // Tên model được tham chiếu
      required: [true, 'Sản phẩm tham chiếu là bắt buộc'],
      unique: true,             // Ràng buộc unique: 1 product = 1 inventory
    },

    /**
     * Tổng số lượng hàng trong kho
     * - Tăng khi: nhập hàng (add-stock)
     * - Giảm khi: xuất hàng (remove-stock), xác nhận bán (sold)
     * - Không được âm
     */
    stock: {
      type: Number,
      default: 0,
      min: [0, 'Tồn kho không được âm'],
    },

    /**
     * Số lượng hàng đang được đặt giữ (chờ xác nhận giao)
     * - Tăng khi: đặt giữ hàng (reservation)
     * - Giảm khi: xác nhận bán (sold)
     * - Không được âm
     * - Không được vượt quá stock
     */
    reserved: {
      type: Number,
      default: 0,
      min: [0, 'Số lượng đặt giữ không được âm'],
    },

    /**
     * Tổng số lượng hàng đã bán thành công (lịch sử tích lũy)
     * - Chỉ tăng khi: xác nhận bán (sold)
     * - Không bao giờ giảm
     * - Không được âm
     */
    soldCount: {
      type: Number,
      default: 0,
      min: [0, 'Số lượng đã bán không được âm'],
    },
  },
  {
    // Tự động thêm trường createdAt và updatedAt
    timestamps: true,
  }
);

// Tạo model từ schema và export
const Inventory = mongoose.model('Inventory', inventorySchema);

module.exports = Inventory;
