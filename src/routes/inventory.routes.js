const express = require('express');
const router = express.Router();

// Nhập các hàm xử lý từ inventory controller
const {
  getAllInventories,
  getInventoryById,
  addStock,
  removeStock,
  reservation,
  sold,
} = require('../controllers/inventory.controller');

/**
 * ROUTES CHO INVENTORY
 * Base URL: /api/inventories
 *
 * GET  /api/inventories             → Lấy toàn bộ danh sách kho hàng (có join với product)
 * GET  /api/inventories/:id         → Lấy thông tin kho hàng theo ID (có join với product)
 * POST /api/inventories/add-stock   → Nhập thêm hàng vào kho (tăng stock)
 * POST /api/inventories/remove-stock→ Xuất hàng khỏi kho (giảm stock)
 * POST /api/inventories/reservation → Đặt trước hàng (giảm stock khả dụng, tăng reserved)
 * POST /api/inventories/sold        → Xác nhận bán hàng (giảm reserved, tăng soldCount)
 */

// Lấy toàn bộ danh sách inventory (có populate thông tin product)
router.get('/', getAllInventories);

// Lấy inventory theo ID (có populate thông tin product)
router.get('/:id', getInventoryById);

// Nhập thêm hàng vào kho
// Body: { product: "<productId>", quantity: <số lượng nhập> }
router.post('/add-stock', addStock);

// Xuất hàng khỏi kho
// Body: { product: "<productId>", quantity: <số lượng xuất> }
router.post('/remove-stock', removeStock);

// Đặt giữ hàng (reservation)
// Giảm số hàng tự do (available), tăng reserved
// Body: { product: "<productId>", quantity: <số lượng đặt giữ> }
router.post('/reservation', reservation);

// Xác nhận bán hàng đã được đặt giữ
// Giảm reserved, giảm stock, tăng soldCount
// Body: { product: "<productId>", quantity: <số lượng bán> }
router.post('/sold', sold);

module.exports = router;
