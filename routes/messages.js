var express = require("express");
var router = express.Router();
let messageModel = require("../schemas/messages");
let messageController = require("../controllers/messages");
let { CheckLogin } = require("../utils/authHandler");

// ========== MIDDLEWARE: Kiểm tra user đã đăng nhập ==========
// Tất cả các route dưới đây đều cần phải đăng nhập để sử dụng

// ========== ROUTE 1: GET / - LẤY DANH SÁCH CUỘC HỘI THOẠI GẦN NHẤT ==========
/**
 * GET /messages/
 * Lấy tin nhắn cuối cùng của mỗi cuộc hội thoại
 * - Bao gồm: tin nhắn user hiện tại gửi + tin nhắn user khác gửi cho user hiện tại
 * - Mỗi cuộc hội thoại chỉ lấy tin nhắn mới nhất
 */
router.get("/", CheckLogin, async function (req, res, next) {
  try {
    // Lấy ID của user hiện tại từ token (được set bởi CheckLogin middleware)
    let currentUserId = req.user._id;

    // Gọi controller để lấy danh sách cuộc hội thoại
    let lastMessages = await messageController.GetLastMessagesWithEachUser(currentUserId);

    // Phản hồi với danh sách tin nhắn
    res.send({
      success: true,
      data: lastMessages,
      message: "Lấy danh sách cuộc hội thoại thành công"
    });
  } catch (error) {
    // Trả về lỗi nếu có
    res.status(500).send({
      success: false,
      message: error.message
    });
  }
});

// ========== ROUTE 2: POST / - GỬI TIN NHẮN ==========
/**
 * POST /messages/
 * Gửi tin nhắn mới
 * 
 * Body yêu cầu:
 * {
 *   "to": "userID của người nhận",
 *   "type": "text" hoặc "file",
 *   "text": "nếu type=text: nội dung tin nhắn, nếu type=file: đường dẫn tới file"
 * }
 */
router.post("/", CheckLogin, async function (req, res, next) {
  try {
    // Lấy ID của user hiện tại (người gửi)
    let fromUserId = req.user._id;

    // Lấy thông tin từ body request
    let { to, type, text } = req.body;

    // ========== VALIDATION: Kiểm tra dữ liệu đầu vào ==========
    if (!to) {
      return res.status(400).send({
        success: false,
        message: "Vui lòng cung cấp ID của người nhận (to)"
      });
    }

    if (!type || !["text", "file"].includes(type)) {
      return res.status(400).send({
        success: false,
        message: "Type phải là 'text' hoặc 'file'"
      });
    }

    if (!text) {
      return res.status(400).send({
        success: false,
        message: "Vui lòng cung cấp nội dung tin nhắn (text)"
      });
    }

    // ========== KIỂM TRA NGƯỜI NHẬN CÓ TỒN TẠI KHÔNG ==========
    let userModel = require("../schemas/users");
    let receiverUser = await userModel.findById(to);
    if (!receiverUser) {
      return res.status(404).send({
        success: false,
        message: "Người nhận không tồn tại"
      });
    }

    // ========== KIỂM TRA KHÔNG GỬI TIN NHẮN CHO CHÍNH MÌNH ==========
    if (fromUserId.toString() === to.toString()) {
      return res.status(400).send({
        success: false,
        message: "Không thể gửi tin nhắn cho chính mình"
      });
    }

    // ========== GỎI CONTROLLER ĐỂ TẠO TIN NHẮN ==========
    let newMessage = await messageController.SendMessage(fromUserId, to, type, text);

    // ========== PHẢN HỒI THÀNH CÔNG ==========
    res.status(201).send({
      success: true,
      data: newMessage,
      message: "Gửi tin nhắn thành công"
    });
  } catch (error) {
    // Trả về lỗi nếu có
    res.status(500).send({
      success: false,
      message: error.message
    });
  }
});

// ========== ROUTE 3: GET /:userID - LẤY TẤT CẢ TIN NHẮN GIỮA 2 NGƯỜI ==========
/**
 * GET /messages/:userID
 * Lấy toàn bộ tin nhắn giữa user hiện tại và một user khác
 * 
 * Tham số URL:
 * - userID: ID của user muốn lấy tin nhắn
 * 
 * Phản hồi sẽ bao gồm:
 * - Tin nhắn từ user hiện tại gửi cho userID
 * - Tin nhắn từ userID gửi cho user hiện tại
 * - Sắp xếp theo thời gian (cũ nhất đầu tiên)
 */
router.get("/:userID", CheckLogin, async function (req, res, next) {
  try {
    // Lấy ID của user hiện tại
    let currentUserId = req.user._id;

    // Lấy ID của user khác từ URL
    let otherUserId = req.params.userID;

    // ========== VALIDATION: Kiểm tra userID có hợp lệ không ==========
    if (!otherUserId) {
      return res.status(400).send({
        success: false,
        message: "Vui lòng cung cấp ID của user"
      });
    }

    // ========== KIỂM TRA USER CÓ TỒN TẠI KHÔNG ==========
    let userModel = require("../schemas/users");
    let otherUser = await userModel.findById(otherUserId);
    if (!otherUser) {
      return res.status(404).send({
        success: false,
        message: "User không tồn tại"
      });
    }

    // ========== GỌI CONTROLLER ĐỂ LẤY TIN NHẮN ==========
    let messages = await messageController.GetMessagesBetweenUsers(currentUserId, otherUserId);

    // ========== PHẢN HỒI THÀNH CÔNG ==========
    res.send({
      success: true,
      data: messages,
      count: messages.length,
      message: "Lấy tin nhắn thành công"
    });
  } catch (error) {
    // Trả về lỗi nếu có
    res.status(500).send({
      success: false,
      message: error.message
    });
  }
});

module.exports = router;
