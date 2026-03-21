// Tải biến môi trường từ file .env TRƯỚC KHI import bất kỳ module nào khác
require('dotenv').config();

const app = require('./app');
const connectDB = require('./config/db');

/**
 * ĐIỂM KHỞI ĐỘNG SERVER (Entry Point)
 *
 * File này chịu trách nhiệm:
 * 1. Kết nối MongoDB
 * 2. Khởi động HTTP server trên cổng được cấu hình
 * 3. Xử lý các lỗi không bắt được (uncaught exceptions)
 */

// Đọc cổng từ biến môi trường, mặc định là 3000 nếu không cấu hình
const PORT = process.env.PORT || 3000;

/**
 * Hàm khởi động ứng dụng theo thứ tự:
 * Kết nối DB → Khởi động server
 * Nếu kết nối DB thất bại, server sẽ không chạy
 */
const startServer = async () => {
  try {
    // Bước 1: Kết nối tới MongoDB
    await connectDB();

    // Bước 2: Bắt đầu lắng nghe request HTTP
    app.listen(PORT, () => {
      console.log('═══════════════════════════════════════════');
      console.log(`🚀 Server đang chạy trên cổng: ${PORT}`);
      console.log(`🌍 Môi trường: ${process.env.NODE_ENV}`);
      console.log(`🔗 URL: http://localhost:${PORT}`);
      console.log('─── API ENDPOINTS ──────────────────────────');
      console.log(`📦 Products:   http://localhost:${PORT}/api/products`);
      console.log(`🏭 Inventory:  http://localhost:${PORT}/api/inventories`);
      console.log(`💊 Health:     http://localhost:${PORT}/health`);
      console.log('═══════════════════════════════════════════');
    });
  } catch (error) {
    // Nếu không thể kết nối DB, dừng ứng dụng
    console.error('❌ Không thể khởi động server:', error.message);
    process.exit(1);
  }
};

// ─── XỬ LÝ LỖI NGOÀI LUỒNG ASYNC ────────────────────────────────────────────

// Bắt lỗi Promise chưa được xử lý (unhandled rejection)
// Ví dụ: timeout kết nối DB, truy vấn thất bại không có try/catch
process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Promise Rejection tại:', promise);
  console.error('Lý do:', reason);
  process.exit(1);
});

// Bắt lỗi đồng bộ không được xử lý (uncaught exception)
// Ví dụ: TypeError, ReferenceError bất ngờ
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error.message);
  process.exit(1);
});

// Khởi động server
startServer();
