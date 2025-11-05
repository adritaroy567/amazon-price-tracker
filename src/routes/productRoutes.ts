import express from "express";
import * as productController from "../controllers/productController";

import { isAuthenticated } from "../middleware/isAuthenticated";

const router = express.Router();

router.get("/", productController.showHome);
router.post("/scrape", productController.scrapeProduct);
router.get("/product/:asin", isAuthenticated, productController.productDetail);
router.get("/product/:asin/price-history", isAuthenticated, productController.priceHistory);

export default router;
