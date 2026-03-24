var express = require("express");
var router = express.Router();
let { CreateUserValidator, validationResult } = require('../utils/validatorHandler')
let userModel = require("../schemas/users");
let userController = require('../controllers/users')
let importUsersController = require('../controllers/importUsers')  // ✅ Import controller mới
let { CheckLogin, CheckRole } = require('../utils/authHandler')


router.get("/", CheckLogin, CheckRole("ADMIN", "MODERATOR"), async function (req, res, next) {
  let users = await userModel
    .find({ isDeleted: false })
    .populate({
      path: 'role',
      select: 'name'
    })
  res.send(users);
});

router.get("/:id",CheckLogin,CheckRole("ADMIN"), async function (req, res, next) {
  try {
    let result = await userModel
      .find({ _id: req.params.id, isDeleted: false })
    if (result.length > 0) {
      res.send(result);
    }
    else {
      res.status(404).send({ message: "id not found" });
    }
  } catch (error) {
    res.status(404).send({ message: "id not found" });
  }
});

router.post("/", CreateUserValidator, validationResult, async function (req, res, next) {
  try {
    let newItem = await userController.CreateAnUser(
      req.body.username, req.body.password, req.body.email, req.body.role
    )
    res.send(newItem);
  } catch (err) {
    res.status(400).send({ message: err.message });
  }
});

router.put("/:id", async function (req, res, next) {
  try {
    let id = req.params.id;
    let updatedItem = await
      userModel.findByIdAndUpdate(id, req.body, { new: true });

    if (!updatedItem) return res.status(404).send({ message: "id not found" });

    let populated = await userModel
      .findById(updatedItem._id)
    res.send(populated);
  } catch (err) {
    res.status(400).send({ message: err.message });
  }
});

router.delete("/:id", async function (req, res, next) {
  try {
    let id = req.params.id;
    let updatedItem = await userModel.findByIdAndUpdate(
      id,
      { isDeleted: true },
      { new: true }
    );
    if (!updatedItem) {
      return res.status(404).send({ message: "id not found" });
    }
    res.send(updatedItem);
  } catch (err) {
    res.status(400).send({ message: err.message });
  }
});

// ========== ROUTE IMPORT USER TỪ FILE EXCEL ==========
// POST /api/v1/users/import-from-file
// Tham số: filePath (đường dẫn tới file Excel)
// Ví dụ: POST /api/v1/users/import-from-file với body: { "filePath": "uploads/user.xlsx" }
router.post("/import-from-file", async function (req, res, next) {
  try {
    // Lấy đường dẫn file từ body request
    let filePath = req.body.filePath;

    // Kiểm tra xem filePath có được cung cấp không
    if (!filePath) {
      return res.status(400).send({ 
        message: "❌ Vui lòng nhập filePath (đường dẫn file Excel)" 
      });
    }

    // Nếu là tên file thôi, thêm thư mục "uploads/" phía trước
    if (!filePath.includes('/') && !filePath.includes('\\')) {
      filePath = `uploads/${filePath}`;
    }

    // Lấy đường dẫn tuyệt đối của file
    const fullPath = require('path').join(__dirname, '..', filePath);

    // Gọi controller để import user từ file
    const result = await importUsersController.importUsersFromExcel(fullPath);

    // Trả về kết quả
    res.send(result);

  } catch (err) {
    res.status(400).send({ message: `❌ ${err.message}` });
  }
});

module.exports = router;