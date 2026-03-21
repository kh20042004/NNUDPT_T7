const mongoose = require('mongoose');

/**
 * CẤU HÌNH KẾT NỐI MONGODB
 *
 * Hàm này thực hiện kết nối tới MongoDB sử dụng URI được cấu hình
 * trong biến môi trường MONGO_URI (xem file .env).
 *
 * Nếu kết nối thất bại, ứng dụng sẽ dừng lại (process.exit(1))
 * để tránh chạy mà không có database.
 */
const connectDB = async () => {
  try {
    // Thực hiện kết nối tới MongoDB với URI từ biến môi trường
    const conn = await mongoose.connect(process.env.MONGO_URI);

    // In ra thông báo kết nối thành công kèm tên host
    console.log(`✅ MongoDB đã kết nối thành công: ${conn.connection.host}`);
  } catch (error) {
    // In ra lỗi chi tiết và dừng ứng dụng nếu không kết nối được
    console.error(`❌ Lỗi kết nối MongoDB: ${error.message}`);
    process.exit(1); // Thoát ứng dụng với mã lỗi 1 (failure)
  }
};

module.exports = connectDB;
