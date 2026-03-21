const Product = require('../models/product.model');

/**
 * CONTROLLER: Product Controller
 *
 * Xử lý các yêu cầu HTTP liên quan đến sản phẩm.
 * Lưu ý quan trọng: Khi tạo sản phẩm (createProduct),
 * hook post('save') trong model sẽ tự động tạo Inventory tương ứng.
 */

// ═══════════════════════════════════════════════════════════════════════════════
// CHỨC NĂNG: Tạo sản phẩm mới
// ENDPOINT:  POST /api/products
// BODY:      { name, description, price, category, imageUrl }
// ═══════════════════════════════════════════════════════════════════════════════
const createProduct = async (req, res) => {
  try {
    // Lấy các trường dữ liệu từ body của request
    const { name, description, price, category, imageUrl } = req.body;

    // Tạo sản phẩm mới trong database
    // SAU KHI lưu thành công, hook post('save') sẽ tự động tạo Inventory
    const product = await Product.create({
      name,
      description,
      price,
      category,
      imageUrl,
    });

    // Trả về thông tin sản phẩm vừa tạo với mã 201 (Created)
    res.status(201).json({
      success: true,
      message: 'Sản phẩm đã được tạo thành công. Inventory đã được khởi tạo.',
      data: product,
    });
  } catch (error) {
    // Xử lý lỗi validation (thiếu field bắt buộc, dữ liệu không hợp lệ,...)
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({
        success: false,
        message: messages.join(', '),
      });
    }
    // Lỗi server không xác định
    res.status(500).json({ success: false, message: error.message });
  }
};

// ═══════════════════════════════════════════════════════════════════════════════
// CHỨC NĂNG: Lấy danh sách tất cả sản phẩm
// ENDPOINT:  GET /api/products
// ═══════════════════════════════════════════════════════════════════════════════
const getAllProducts = async (req, res) => {
  try {
    // Lấy tất cả sản phẩm, sắp xếp mới nhất lên đầu
    const products = await Product.find().sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: products.length, // Tổng số sản phẩm
      data: products,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ═══════════════════════════════════════════════════════════════════════════════
// CHỨC NĂNG: Lấy thông tin một sản phẩm theo ID
// ENDPOINT:  GET /api/products/:id
// PARAMS:    id - MongoDB ObjectId của sản phẩm
// ═══════════════════════════════════════════════════════════════════════════════
const getProductById = async (req, res) => {
  try {
    // Tìm sản phẩm theo ID từ URL params
    const product = await Product.findById(req.params.id);

    // Nếu không tìm thấy sản phẩm, trả về lỗi 404
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy sản phẩm',
      });
    }

    res.status(200).json({ success: true, data: product });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { createProduct, getAllProducts, getProductById };
