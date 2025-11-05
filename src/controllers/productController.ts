import { Request, Response } from "express";
import { scrapeAmazonProduct } from "../models/scraper";
import { saveProduct, loadAllProducts, getProductByAsin, getPriceHistory, searchProductsByName, linkUserToProduct, getProductsByUser } from "../models/productModel";

export async function showHome(req: Request, res: Response) {
  const search = req.query.search ? String(req.query.search) : '';
  let allProducts = []

  if (req.isAuthenticated()) {
    if (search)
      allProducts = await searchProductsByName(search);
    else
      allProducts = await getProductsByUser(req.user.id);
  }
  
  res.render("index", { allProducts, search });
}

export async function scrapeProduct(req: Request, res: Response) {
  const { url } = req.body;
  if (!req.isAuthenticated()) {
    req.session.scrapeIntent = { url }
    return req.session.save((err) => {
      if (err)
        return res.status(500).send("Session save failed");
      res.redirect('/auth/google')
    })
  }
  const result = await scrapeAmazonProduct(url);
  if (!result.error) {
    await saveProduct(result);
    // Find the product row (assumes asin is unique)
    const product = await getProductByAsin(result.asin);

    if (req.user && product) {
      await linkUserToProduct(req.user.id, product.id);
    }
  }
  res.render("result", { result, url });
}

export async function productDetail(req: Request, res: Response) {
  const asin = req.params.asin;
  const product = await getProductByAsin(asin);
  if (!product) return res.status(404).render("productNotFound", { asin });
  res.render("productDetail", { product });
}

export async function priceHistory(req: Request, res: Response) {
  const product = await getProductByAsin(req.params.asin);
  if (!product) return res.status(404).json([]);
  const history = await getPriceHistory(product.id);
  res.json(history);
}
