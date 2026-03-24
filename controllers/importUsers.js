// ========== CONTROLLER XỬ LÝ IMPORT USER TỪ FILE EXCEL ==========
const ExcelJS = require('exceljs');
const path = require('path');
const userModel = require('../schemas/users');
const roleModel = require('../schemas/roles');
const userController = require('./users');
const { generateRandomPassword } = require('../utils/passwordGenerator');
const { sendPasswordEmail } = require('../utils/mailHandler');

module.exports = {
    // Hàm import user từ file Excel
    importUsersFromExcel: async function (filePath) {
        try {
            console.log('\n========== BẮT ĐẦU IMPORT USER ==========');
            console.log(`📁 Đang xử lý file: ${filePath}`);

            // ========== BƯỚC 1: ĐỌC FILE EXCEL ==========
            // Khởi tạo workbook từ file Excel
            const workbook = new ExcelJS.Workbook();
            await workbook.xlsx.readFile(filePath);

            // Lấy worksheet đầu tiên (mặc định)
            const worksheet = workbook.worksheets[0];
            
            if (!worksheet) {
                throw new Error('❌ Không tìm thấy sheet nào trong file Excel');
            }

            console.log(`✅ Đọc file thành công. Sheet name: ${worksheet.name}`);

            // ========== BƯỚC 2: LẤY ROLE "USER" ==========
            // Tìm role "user" trong database
            let userRole = await roleModel.findOne({ name: 'user' });
            
            if (!userRole) {
                // Nếu chưa có role "user", tạo mới
                console.log('⚠️  Không tìm thấy role "user", tạo mới...');
                userRole = new roleModel({ name: 'user', description: 'Người dùng bình thường' });
                await userRole.save();
                console.log('✅ Tạo role "user" thành công');
            } else {
                console.log('✅ Tìm thấy role "user"');
            }

            // ========== BƯỚC 3: DUYỆT TẤT CẢ HÀNG TRONG FILE ==========
            let importedCount = 0;    // Đếm số user nhập thành công
            let failedCount = 0;      // Đếm số user nhập thất bại
            const failedUsers = [];   // Lưu thông tin user nhập thất bại

            // ========== CÁCH MỚI: Dùng async/await đúng cách ==========
            // Duyệt tất cả rows trong worksheet
            for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber++) {
                const row = worksheet.getRow(rowNumber);

                try {
                    // ========== SỬA: Lấy value thay vì formula ==========
                    // Lấy username từ cột A (cột thứ 1)
                    const usernameCell = row.getCell(1);
                    let username = usernameCell.value;
                    
                    // Lấy email từ cột B (cột thứ 2)
                    const emailCell = row.getCell(2);
                    let email = emailCell.value;
                    
                    // ========== QUAN TRỌNG: Xử lý Excel formula object ==========
                    // Nếu là formula, lấy result
                    if (emailCell.type === 'formula') {
                        // Thử lấy result trước (giá trị tính toán của formula)
                        if (emailCell.result) {
                            email = emailCell.result;
                        }
                    }
                    
                    // Convert thành string và xóa khoảng trắng
                    username = String(username).trim();
                    email = String(email).trim();
                    
                    // ========== DEBUG: Nếu email vẫn là [object Object] ==========
                    if (email === '[object Object]') {
                        console.log(`⚠️  Hàng ${rowNumber}: Email là object, cấu trúc:`, emailCell.value);
                        // Thử lấy raw value hoặc text
                        email = emailCell.text || emailCell.hyperlink || '';
                        console.log(`   Thử lấy alternative: ${email}`);
                    }

                    // Kiểm tra xem username và email có rỗng không
                    if (!username || !email) {
                        console.log(`⚠️  Hàng ${rowNumber}: username hoặc email bị rỗng, bỏ qua`);
                        failedCount++;
                        failedUsers.push({ row: rowNumber, username, email, reason: 'Username hoặc email rỗng' });
                        continue;  // Bỏ qua row này và sang row tiếp theo
                    }

                    // ========== BƯỚC 4: TẠO PASSWORD NGẪU NHIÊN ==========
                    // Gọi hàm generate random password 16 ký tự
                    const randomPassword = generateRandomPassword();
                    console.log(`\n👤 Hàng ${rowNumber}: ${username} (${email})`);

                    // ========== BƯỚC 5: KIỂM TRA USER ĐÃ TỒN TẠI ==========
                    // Kiểm tra username đã tồn tại chưa
                    const existingUsername = await userModel.findOne({ username: username });
                    if (existingUsername) {
                        throw new Error(`Username "${username}" đã tồn tại`);
                    }

                    // Kiểm tra email đã tồn tại chưa
                    const existingEmail = await userModel.findOne({ email: email });
                    if (existingEmail) {
                        throw new Error(`Email "${email}" đã tồn tại`);
                    }

                    // ========== BƯỚC 6: TẠO USER MỚI ==========
                    // Gọi hàm tạo user từ controller cũ
                    const newUser = await userController.CreateAnUser(
                        username,           // username
                        randomPassword,     // password (sẽ được hash tự động)
                        email,              // email
                        userRole._id,       // role ID = role "user"
                        null,               // session
                        username,           // fullName (mặc định = username)
                        'https://i.sstatic.net/l60Hf.png', // avatar default
                        false               // status default = false
                    );

                    // ========== BƯỚC 7: GỬI EMAIL PASSWORD ==========
                    // Gửi email chứa password tới email của user
                    const emailResult = await sendPasswordEmail(email, randomPassword, username);

                    if (emailResult.success) {
                        console.log(`   ✅ Tạo user thành công`);
                        console.log(`   ✅ Email đã gửi`);
                        importedCount++;
                    } else {
                        console.log(`   ✅ Tạo user thành công nhưng ❌ Gửi email thất bại: ${emailResult.error}`);
                        failedCount++;
                        failedUsers.push({ row: rowNumber, username, email, reason: 'Lỗi gửi email: ' + emailResult.error });
                    }

                } catch (error) {
                    // Nếu có lỗi xảy ra
                    console.error(`   ❌ Hàng ${rowNumber}: ${error.message}`);
                    failedCount++;
                    const row = worksheet.getRow(rowNumber);
                    failedUsers.push({ 
                        row: rowNumber, 
                        username: row.getCell(1).value,
                        email: row.getCell(2).value,
                        reason: error.message 
                    });
                }
            }

            // ========== BƯỚC 8: HIỂN THỊ KẾT QUẢ ==========
            console.log('\n========== KẾT QUẢ IMPORT ==========');
            console.log(`✅ Nhập thành công: ${importedCount} user`);
            console.log(`❌ Nhập thất bại: ${failedCount} user`);
            
            if (failedUsers.length > 0) {
                console.log('\n📋 Chi tiết user thất bại:');
                failedUsers.forEach(user => {
                    console.log(`   - Hàng ${user.row}: ${user.username} (${user.email}) - ${user.reason}`);
                });
            }

            return {
                success: true,
                importedCount: importedCount,
                failedCount: failedCount,
                failedUsers: failedUsers
            };

        } catch (error) {
            console.error('❌ Lỗi import:', error.message);
            return {
                success: false,
                error: error.message
            };
        }
    }
}
