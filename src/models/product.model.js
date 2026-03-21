const mongoose = require('mongoose');

/**
 * SCHEMA: Product (Sản phẩm)
 *
 * Đây là model chính để quản lý thông tin sản phẩm.
 * Mỗi khi một Product được tạo mới và lưu vào database,
 * hook post('save') sẽ tự động tạo một Inventory tương ứng.
 */
const productSchema = new mongoose.Schema(
  {
    // Tên sản phẩm - bắt buộc phải có
    name: {
      type: String,
      required: [true, 'Tên sản phẩm là bắt buộc'],
      trim: true, // Tự động xóa khoảng trắng đầu/cuối
    },

    // Mô tả sản phẩm - không bắt buộc
    description: {
      type: String,
      trim: true,
      default: '',
    },

    // Giá sản phẩm - bắt buộc, không được âm
    price: {
      type: Number,
      required: [true, 'Giá sản phẩm là bắt buộc'],
      min: [0, 'Giá không được âm'],
    },

    // Danh mục sản phẩm
    category: {
      type: String,
      trim: true,
      default: 'General',
    },

    // Đường dẫn hình ảnh sản phẩm
    imageUrl: {
      type: String,
      default: '',
    },
  },
  {
    // Tự động thêm createdAt và updatedAt
    timestamps: true,
  }
);

/**
 * HOOK: post('save') - Chạy SAU KHI lưu document vào database
 *
 * Mục đích: Tự động tạo một bản ghi Inventory cho sản phẩm vừa được tạo.
 * - Chỉ chạy khi document mới được INSERT (không chạy khi UPDATE)
 * - Kiểm tra xem inventory đã tồn tại chưa để tránh tạo trùng
 * - Nếu tạo inventory thất bại, chỉ log lỗi, không rollback product
 *
 * Lý do dùng post('save') thay vì pre('save'):
 * → post('save') đảm bảo product đã có _id hợp lệ trong DB trước khi tạo inventory
 */
productSchema.post('save', async function (doc) {
  try {
    // Lấy model Inventory (dùng mongoose.model để tránh circular require)
    const Inventory = mongoose.model('Inventory');

    // Kiểm tra inventory đã tồn tại chưa (phòng trường hợp chạy lại)
    const existingInventory = await Inventory.findOne({ product: doc._id });

    if (!existingInventory) {
      // Tạo inventory mới với giá trị mặc định bằng 0
      await Inventory.create({
        product: doc._id, // Liên kết với product vừa tạo
        stock: 0,         // Tồn kho ban đầu = 0
        reserved: 0,      // Số lượng đặt giữ ban đầu = 0
        soldCount: 0,     // Số lượng đã bán ban đầu = 0
      });
      console.log(`📦 Inventory đã được tạo cho sản phẩm: ${doc.name} (ID: ${doc._id})`);
    }
  } catch (error) {
    // Chỉ ghi log lỗi, không throw để tránh ảnh hưởng đến response của product
    console.error(`❌ Lỗi khi tạo inventory cho sản phẩm ${doc._id}:`, error.message);
  }
});

// Tạo model từ schema và export
const Product = mongoose.model('Product', productSchema);

module.exports = Product;
