const express = require('express');
const morgan = require('morgan');

// Nhập các router
const productRoutes = require('./routes/product.routes');
const inventoryRoutes = require('./routes/inventory.routes');

/**
 * KHỞI TẠO ỨNG DỤNG EXPRESS
 *
 * File này chịu trách nhiệm cấu hình middleware và gắn kết các routes.
 * Được tách riêng khỏi server.js để dễ test và mở rộng.
 */
const app = express();

// ─── MIDDLEWARE ───────────────────────────────────────────────────────────────

// Chuyển đổi request body từ JSON sang JavaScript object
// Cần thiết để đọc req.body trong controllers
app.use(express.json());

// Chuyển đổi dữ liệu dạng URL-encoded (form submit)
app.use(express.urlencoded({ extended: true }));

// Log mỗi HTTP request ra console (chỉ dùng khi development)
// Ví dụ: POST /api/inventories/add-stock 200 45ms
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// ─── ROUTES ───────────────────────────────────────────────────────────────────

// Route kiểm tra server đang chạy
// GET /health → { status: "OK", message: "..." }
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    message: 'Server đang hoạt động bình thường',
    timestamp: new Date().toISOString(),
  });
});

// Gắn các route chính:
// Tất cả request đến /api/products → xử lý bởi productRoutes
app.use('/api/products', productRoutes);

// Tất cả request đến /api/inventories → xử lý bởi inventoryRoutes
app.use('/api/inventories', inventoryRoutes);

// ─── XỬ LÝ ROUTE KHÔNG TỒN TẠI ───────────────────────────────────────────────
// Nếu không có route nào khớp với request, trả về lỗi 404
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Không tìm thấy endpoint: ${req.method} ${req.originalUrl}`,
  });
});

// ─── XỬ LÝ LỖI TOÀN CỤC ─────────────────────────────────────────────────────
// Middleware xử lý lỗi cuối cùng, bắt toàn bộ lỗi chưa được xử lý
// Phải có đủ 4 tham số: (err, req, res, next)
app.use((err, req, res, next) => {
  console.error('❌ Lỗi server:', err.stack);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Lỗi server nội bộ',
  });
});

module.exports = app;
