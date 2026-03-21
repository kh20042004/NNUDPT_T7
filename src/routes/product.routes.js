const express = require('express');
const router = express.Router();

// Nhập các hàm xử lý từ controller
const {
  createProduct,
  getAllProducts,
  getProductById,
} = require('../controllers/product.controller');

/**
 * ROUTES CHO PRODUCT
 * Base URL: /api/products
 *
 * GET    /api/products       → Lấy danh sách tất cả sản phẩm
 * POST   /api/products       → Tạo sản phẩm mới (kèm theo tự động tạo inventory)
 * GET    /api/products/:id   → Lấy thông tin một sản phẩm theo ID
 */

// Lấy tất cả sản phẩm
router.get('/', getAllProducts);

// Tạo sản phẩm mới
// Lưu ý: Khi tạo sản phẩm thành công, hệ thống sẽ tự động tạo Inventory tương ứng
router.post('/', createProduct);

// Lấy sản phẩm theo ID
router.get('/:id', getProductById);

module.exports = router;
