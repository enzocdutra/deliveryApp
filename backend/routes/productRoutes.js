import { Router } from "express";
import { 
  listProducts, 
  getProduct, 
  getProductImage,
  createProduct, 
  updateProduct, 
  deleteProduct, 
  listProductsByCategory,
  updateProductStatus
} from "../controllers/productController.js";
import { requireOperator } from "../middleware/operatorMiddleware.js";

const router = Router();

router.get("/", listProducts);
router.get("/:id/imagem", getProductImage);
router.get("/:id", getProduct);
router.post("/", requireOperator, createProduct);
router.put("/:id", requireOperator, updateProduct);
router.patch("/:id/status", requireOperator, updateProductStatus);
router.delete("/:id", requireOperator, deleteProduct);
router.get("/categoria/:categoria", listProductsByCategory);

export default router;
