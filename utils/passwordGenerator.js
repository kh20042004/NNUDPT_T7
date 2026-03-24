// Hàm tạo mật khẩu ngẫu nhiên
const crypto = require('crypto');

module.exports = {
    // Hàm générate password ngẫu nhiên 16 ký tự
    generateRandomPassword: function () {
        // Tập hợp các ký tự có thể sử dụng: chữ hoa, chữ thường, số, ký tự đặc biệt
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
        // Khởi tạo mật khẩu rỗng
        let password = '';
        
        // Lặp 16 lần để tạo 16 ký tự
        for (let i = 0; i < 16; i++) {
            // Tạo số ngẫu nhiên từ 0 đến độ dài của tập hợp ký tự
            const randomIndex = Math.floor(Math.random() * chars.length);
            // Thêm ký tự vào mật khẩu
            password += chars[randomIndex];
        }
        
        return password;
    }
}
