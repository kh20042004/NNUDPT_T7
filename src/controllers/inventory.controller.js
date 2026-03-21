const Inventory = require('../models/inventory.model');

/**
 * CONTROLLER: Inventory Controller
 *
 * Quản lý toàn bộ nghiệp vụ kho hàng bao gồm:
 * 1. getAllInventories  - Xem toàn bộ kho hàng
 * 2. getInventoryById  - Xem kho hàng theo ID
 * 3. addStock          - Nhập thêm hàng vào kho
 * 4. removeStock       - Xuất hàng khỏi kho
 * 5. reservation       - Đặt giữ hàng (khóa một phần stock)
 * 6. sold              - Xác nhận bán hàng đã được đặt giữ
 *
 * Luồng nghiệp vụ điển hình:
 *   Tạo Product → [auto] Tạo Inventory (stock=0)
 *   → addStock (nhập hàng)
 *   → reservation (khách đặt hàng)
 *   → sold (xác nhận giao hàng thành công)
 */

// ─── HELPER: Tìm inventory theo productId ────────────────────────────────────
// Dùng nội bộ trong controller, không expose ra ngoài
const findInventoryByProduct = async (productId) => {
  return await Inventory.findOne({ product: productId }).populate(
    'product',
    'name description price category imageUrl'
  );
};

// ═══════════════════════════════════════════════════════════════════════════════
// CHỨC NĂNG: Lấy toàn bộ danh sách kho hàng
// ENDPOINT:  GET /api/inventories
// MÔ TẢ:     Trả về tất cả inventory, có join (populate) với thông tin product
// ═══════════════════════════════════════════════════════════════════════════════
const getAllInventories = async (req, res) => {
  try {
    const inventories = await Inventory.find()
      // populate: thay thế trường 'product' (ObjectId) bằng thông tin thực từ collection products
      .populate('product', 'name description price category imageUrl')
      .sort({ createdAt: -1 }); // Sắp xếp mới nhất lên đầu

    res.status(200).json({
      success: true,
      count: inventories.length, // Tổng số bản ghi inventory
      data: inventories,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ═══════════════════════════════════════════════════════════════════════════════
// CHỨC NĂNG: Lấy thông tin kho hàng theo ID
// ENDPOINT:  GET /api/inventories/:id
// PARAMS:    id - MongoDB ObjectId của inventory
// MÔ TẢ:     Trả về 1 inventory, có join (populate) với thông tin product
// ═══════════════════════════════════════════════════════════════════════════════
const getInventoryById = async (req, res) => {
  try {
    // Tìm inventory theo ID, đồng thời populate thông tin product liên quan
    const inventory = await Inventory.findById(req.params.id).populate(
      'product',
      'name description price category imageUrl'
    );

    // Nếu không tìm thấy, trả về lỗi 404
    if (!inventory) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy thông tin kho hàng',
      });
    }

    res.status(200).json({ success: true, data: inventory });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ═══════════════════════════════════════════════════════════════════════════════
// CHỨC NĂNG: Nhập thêm hàng vào kho (Add Stock)
// ENDPOINT:  POST /api/inventories/add-stock
// BODY:      { product: "<productId>", quantity: <số lượng nhập> }
// TÁC ĐỘNG:  stock += quantity
// ═══════════════════════════════════════════════════════════════════════════════
const addStock = async (req, res) => {
  try {
    const { product, quantity } = req.body;

    // Kiểm tra dữ liệu đầu vào bắt buộc
    if (!product || quantity === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Thiếu dữ liệu: product và quantity là bắt buộc',
      });
    }

    // Số lượng nhập phải là số dương
    if (quantity <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Số lượng nhập phải là số dương (> 0)',
      });
    }

    // Tìm inventory của sản phẩm tương ứng
    const inventory = await findInventoryByProduct(product);
    if (!inventory) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy inventory cho sản phẩm này',
      });
    }

    // Tăng stock lên theo số lượng nhập
    inventory.stock += quantity;
    await inventory.save(); // Lưu thay đổi vào database

    res.status(200).json({
      success: true,
      message: `Đã nhập thêm ${quantity} sản phẩm vào kho`,
      data: inventory,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ═══════════════════════════════════════════════════════════════════════════════
// CHỨC NĂNG: Xuất hàng khỏi kho (Remove Stock)
// ENDPOINT:  POST /api/inventories/remove-stock
// BODY:      { product: "<productId>", quantity: <số lượng xuất> }
// TÁC ĐỘNG:  stock -= quantity
// RÀNG BUỘC: Chỉ được xuất hàng không bị đặt giữ (stock - reserved >= quantity)
// ═══════════════════════════════════════════════════════════════════════════════
const removeStock = async (req, res) => {
  try {
    const { product, quantity } = req.body;

    // Kiểm tra dữ liệu đầu vào bắt buộc
    if (!product || quantity === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Thiếu dữ liệu: product và quantity là bắt buộc',
      });
    }

    // Số lượng xuất phải là số dương
    if (quantity <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Số lượng xuất phải là số dương (> 0)',
      });
    }

    // Tìm inventory của sản phẩm tương ứng
    const inventory = await findInventoryByProduct(product);
    if (!inventory) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy inventory cho sản phẩm này',
      });
    }

    // Tính số hàng có thể xuất: chỉ được xuất phần hàng KHÔNG bị đặt giữ
    // Ví dụ: stock=100, reserved=30 → chỉ được xuất tối đa 70
    const availableStock = inventory.stock - inventory.reserved;
    if (quantity > availableStock) {
      return res.status(400).json({
        success: false,
        message: `Không thể xuất ${quantity} sản phẩm. Số lượng khả dụng (chưa đặt giữ) là: ${availableStock}`,
      });
    }

    // Giảm stock theo số lượng xuất
    inventory.stock -= quantity;
    await inventory.save(); // Lưu thay đổi vào database

    res.status(200).json({
      success: true,
      message: `Đã xuất ${quantity} sản phẩm khỏi kho`,
      data: inventory,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ═══════════════════════════════════════════════════════════════════════════════
// CHỨC NĂNG: Đặt giữ hàng - Reservation
// ENDPOINT:  POST /api/inventories/reservation
// BODY:      { product: "<productId>", quantity: <số lượng đặt giữ> }
//
// TÁC ĐỘNG theo đề bài:
//   stock    -= quantity  (hàng được "lấy ra" khỏi kho tự do, chuyển sang giữ)
//   reserved += quantity  (số lượng đang được đặt giữ tăng lên)
//
// Ý nghĩa: stock = hàng thực có thể mua tự do
//          reserved = hàng đang chờ xác nhận giao
// RÀNG BUỘC: quantity <= stock (không được đặt giữ nhiều hơn hàng còn trong kho)
// ═══════════════════════════════════════════════════════════════════════════════
const reservation = async (req, res) => {
  try {
    const { product, quantity } = req.body;

    // Kiểm tra dữ liệu đầu vào bắt buộc
    if (!product || quantity === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Thiếu dữ liệu: product và quantity là bắt buộc',
      });
    }

    // Số lượng đặt giữ phải là số dương
    if (quantity <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Số lượng đặt giữ phải là số dương (> 0)',
      });
    }

    // Tìm inventory của sản phẩm tương ứng
    const inventory = await findInventoryByProduct(product);
    if (!inventory) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy inventory cho sản phẩm này',
      });
    }

    // Kiểm tra: số lượng đặt giữ không được vượt quá stock hiện có
    if (quantity > inventory.stock) {
      return res.status(400).json({
        success: false,
        message: `Không thể đặt giữ ${quantity} sản phẩm. Tồn kho hiện tại chỉ còn: ${inventory.stock}`,
      });
    }

    // Theo đề bài: giảm stock VÀ tăng reserved cùng một lượng
    // → Hàng được "chuyển" từ kho tự do sang trạng thái đặt giữ
    inventory.stock    -= quantity; // Giảm stock: hàng không còn tự do nữa
    inventory.reserved += quantity; // Tăng reserved: hàng đang được giữ chỗ
    await inventory.save(); // Lưu thay đổi vào database

    res.status(200).json({
      success: true,
      message: `Đã đặt giữ thành công ${quantity} sản phẩm`,
      data: inventory,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ═══════════════════════════════════════════════════════════════════════════════
// CHỨC NĂNG: Xác nhận bán hàng - Sold
// ENDPOINT:  POST /api/inventories/sold
// BODY:      { product: "<productId>", quantity: <số lượng bán> }
//
// TÁC ĐỘNG theo đề bài:
//   reserved  -= quantity  (hàng được xác nhận bán → giải phóng khỏi reserved)
//   soldCount += quantity  (ghi nhận vào lịch sử đã bán)
//
// Lưu ý: stock KHÔNG thay đổi ở bước này
//   → Vì stock đã bị giảm từ bước reservation trước đó rồi
//   → Ở bước này chỉ chuyển trạng thái từ "reserved" sang "sold"
// RÀNG BUỘC: quantity <= reserved (chỉ bán được hàng đã đặt giữ)
// ═══════════════════════════════════════════════════════════════════════════════
const sold = async (req, res) => {
  try {
    const { product, quantity } = req.body;

    // Kiểm tra dữ liệu đầu vào bắt buộc
    if (!product || quantity === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Thiếu dữ liệu: product và quantity là bắt buộc',
      });
    }

    // Số lượng bán phải là số dương
    if (quantity <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Số lượng bán phải là số dương (> 0)',
      });
    }

    // Tìm inventory của sản phẩm tương ứng
    const inventory = await findInventoryByProduct(product);
    if (!inventory) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy inventory cho sản phẩm này',
      });
    }

    // Kiểm tra: chỉ được bán hàng đã được đặt giữ trước
    // Không được bán nhiều hơn số lượng đang được reserved
    if (quantity > inventory.reserved) {
      return res.status(400).json({
        success: false,
        message: `Không thể xác nhận bán ${quantity} sản phẩm. Chỉ có ${inventory.reserved} sản phẩm đang được đặt giữ`,
      });
    }

    // Theo đề bài: chỉ cập nhật 2 trường
    inventory.reserved  -= quantity; // Giảm reserved: hàng đã giao, không còn "giữ" nữa
    inventory.soldCount += quantity; // Tăng soldCount: ghi nhận lịch sử bán hàng
    // stock KHÔNG thay đổi (đã giảm ở bước reservation)

    await inventory.save(); // Lưu thay đổi vào database

    res.status(200).json({
      success: true,
      message: `Đã xác nhận bán thành công ${quantity} sản phẩm`,
      data: inventory,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Export tất cả các hàm controller
module.exports = {
  getAllInventories,
  getInventoryById,
  addStock,
  removeStock,
  reservation,
  sold,
};
