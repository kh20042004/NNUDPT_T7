let messageModel = require("../schemas/messages");

module.exports = {
  // ========== HÀM LẤY TẤT CẢ TIN NHẮN GIỮA 2 NGƯỜI DÙNG ==========
  /**
   * Lấy toàn bộ tin nhắn giữa user hiện tại và một user khác
   * @param {string} currentUserId - ID của user hiện tại
   * @param {string} otherUserId - ID của user muốn xem tin nhắn
   * @returns {Array} Mảng chứa tất cả tin nhắn giữa 2 user
   */
  GetMessagesBetweenUsers: async function (currentUserId, otherUserId) {
    try {
      // Truy vấn tin nhắn từ user hiện tại gửi cho user khác + tin nhắn từ user khác gửi cho user hiện tại
      let messages = await messageModel
        .find({
          $or: [
            // Tin nhắn từ user hiện tại gửi cho user khác
            { from: currentUserId, to: otherUserId },
            // Tin nhắn từ user khác gửi cho user hiện tại
            { from: otherUserId, to: currentUserId }
          ],
          isDeleted: false
        })
        // Điền thông tin người gửi và người nhận (lấy username, email, avatarUrl)
        .populate({
          path: "from",
          select: "username email avatarUrl"
        })
        .populate({
          path: "to",
          select: "username email avatarUrl"
        })
        // Sắp xếp theo thời gian tạo (cũ nhất đầu tiên)
        .sort({ createdAt: 1 });

      return messages;
    } catch (error) {
      throw new Error(`Lỗi khi lấy tin nhắn: ${error.message}`);
    }
  },

  // ========== HÀM GỬI TIN NHẮN ==========
  /**
   * Tạo và gửi một tin nhắn mới
   * @param {string} fromUserId - ID của người gửi
   * @param {string} toUserId - ID của người nhận
   * @param {string} type - Loại tin nhắn: "text" hoặc "file"
   * @param {string} text - Nội dung (text hoặc đường dẫn file)
   * @returns {Object} Tin nhắn đã được tạo
   */
  SendMessage: async function (fromUserId, toUserId, type, text) {
    try {
      // Tạo tin nhắn mới
      let newMessage = new messageModel({
        from: fromUserId,
        to: toUserId,
        messageContent: {
          type: type,
          text: text
        }
      });

      // Lưu tin nhắn vào database
      await newMessage.save();

      // Điền thông tin người gửi và người nhận sau khi lưu
      await newMessage.populate({
        path: "from",
        select: "username email avatarUrl"
      });
      await newMessage.populate({
        path: "to",
        select: "username email avatarUrl"
      });

      return newMessage;
    } catch (error) {
      throw new Error(`Lỗi khi gửi tin nhắn: ${error.message}`);
    }
  },

  // ========== HÀM LẤY CUỘC HỘI THOẠI GẦN NHẤT ==========
  /**
   * Lấy tin nhắn cuối cùng của mỗi cuộc hội thoại của user hiện tại
   * (Mỗi user mà user hiện tại đã nhắn tin hoặc user khác đã nhắn tin cho user hiện tại)
   * @param {string} currentUserId - ID của user hiện tại
   * @returns {Array} Mảng chứa tin nhắn cuối cùng của mỗi cuộc hội thoại
   */
  GetLastMessagesWithEachUser: async function (currentUserId) {
    try {
      // Lấy tất cả tin nhắn của user hiện tại
      let allMessages = await messageModel
        .find({
          $or: [
            { from: currentUserId },
            { to: currentUserId }
          ],
          isDeleted: false
        })
        .populate({
          path: "from",
          select: "username email avatarUrl"
        })
        .populate({
          path: "to",
          select: "username email avatarUrl"
        })
        .sort({ createdAt: -1 });

      // Dùng Map để lưu tin nhắn cuối cùng của mỗi user
      let conversationMap = new Map();

      for (let message of allMessages) {
        // Xác định user khác trong cuộc hội thoại
        let otherUserId = message.from._id.toString() === currentUserId
          ? message.to._id.toString()
          : message.from._id.toString();

        // Nếu user khác chưa có tin nhắn trong Map, lưu tin nhắn này
        // (vì đã sắp xếp theo thời gian giảm dần, nên cái đầu tiên sẽ là tin nhắn mới nhất)
        if (!conversationMap.has(otherUserId)) {
          conversationMap.set(otherUserId, message);
        }
      }

      // Chuyển Map thành Array
      return Array.from(conversationMap.values());
    } catch (error) {
      throw new Error(`Lỗi khi lấy danh sách cuộc hội thoại: ${error.message}`);
    }
  }
};
