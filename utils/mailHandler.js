const nodemailer = require("nodemailer");

// ========== CẤU HÌNH NODEMAILER VỚI MAILTRAP SANDBOX ==========
// Thông tin kết nối tới MailTrap SMTP server
const transporter = nodemailer.createTransport({
    host: "sandbox.smtp.mailtrap.io",
    port: 2525,                    // ✅ Port 2525 (MailTrap Sandbox)
    secure: false,                 // ✅ false cho port 2525
    auth: {
        user: "a94f72cafc0218",    // ✅ Username MailTrap Sandbox
        pass: "546e37e319c52c",    // ✅ Password MailTrap Sandbox
    },
});

module.exports = {
    // Hàm gửi email reset password (cũ)
    sendMail: async (to,url) => {
        const info = await transporter.sendMail({
            from: 'Admin@hahah.com',
            to: to,
            subject: "request resetpassword email",
            text: "click vao day de reset", // Plain-text version of the message
            html: "click vao <a href="+url+">day</a> de reset", // HTML version of the message
        });

        console.log("Message sent:", info.messageId);
    },

    // ========== HÀM MỚI: Gửi email password cho user mới ==========
    sendPasswordEmail: async (to, password, username) => {
        try {
            // Tạo nội dung email đẹp hơn với HTML
            const htmlContent = `
                <div style="font-family: Arial, sans-serif; padding: 20px; background-color: #f5f5f5;">
                    <div style="background-color: white; padding: 20px; border-radius: 5px; max-width: 500px; margin: 0 auto;">
                        <h2 style="color: #333;">Chào mừng, ${username}!</h2>
                        <p style="color: #666;">Tài khoản của bạn đã được tạo thành công.</p>
                        
                        <div style="background-color: #f0f0f0; padding: 15px; border-radius: 5px; margin: 20px 0;">
                            <p style="color: #999; margin: 0; font-size: 12px;">MẬT KHẨU TẠM THỜI:</p>
                            <p style="color: #000; margin: 10px 0; font-size: 18px; font-weight: bold; letter-spacing: 2px;">
                                ${password}
                            </p>
                        </div>

                        <p style="color: #666;">
                            <strong>Lưu ý:</strong> Vui lòng đổi mật khẩu sau lần đăng nhập đầu tiên.
                        </p>
                        
                        <p style="color: #999; font-size: 12px; margin-top: 30px;">
                            Đây là email tự động, vui lòng không trả lời.
                        </p>
                    </div>
                </div>
            `;

            // Gửi email
            const info = await transporter.sendMail({
                from: 'Admin@hahah.com',
                to: to,
                subject: `Mật khẩu tài khoản của bạn - ${username}`,
                text: `Mật khẩu tài khoản: ${password}`,
                html: htmlContent
            });

            console.log(`✅ Email gửi thành công tới ${to}:`, info.messageId);
            return { success: true, messageId: info.messageId };
        } catch (error) {
            console.error(`❌ Lỗi gửi email tới ${to}:`, error.message);
            return { success: false, error: error.message };
        }
    }
}
