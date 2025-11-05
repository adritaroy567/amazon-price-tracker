import pool from "../config/db";
import { Product, ProductScrapeResult, PriceHistoryEntry } from "../types/product";

const createTableQuery = `
CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  asin TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  price TEXT,
  rating TEXT,
  image TEXT,
  urls TEXT[],
  scraped_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  google_id TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  photo TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS product_price_history (
  id SERIAL PRIMARY KEY,
  product_id INTEGER REFERENCES products(id),
  price TEXT,
  recorded_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_scraped_products (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
  scraped_at TIMESTAMP DEFAULT NOW(),
  UNIQUE (user_id, product_id)
);
`;

export async function ensureProductsTable(): Promise<void> {
  await pool.query(createTableQuery);
}

export async function saveProduct(product: ProductScrapeResult): Promise<void> {
  const { asin, Title, Price, Rating, Image, URL } = product;
  const checkRes = await pool.query("SELECT urls FROM products WHERE asin = $1", [asin]);
  if (checkRes.rows.length > 0) {
    const urls: string[] = checkRes.rows[0].urls || [];
    if (!urls.includes(URL)) {
      await pool.query(
        "UPDATE products SET urls = array_append(urls, $1), title = $2, price = $3, rating = $4, image = $5, scraped_at = NOW() WHERE asin = $6",
        [URL, Title, Price, Rating, Image, asin]
      );
    } else {
      await pool.query(
        "UPDATE products SET title = $1, price = $2, rating = $3, image = $4, scraped_at = NOW() WHERE asin = $5",
        [Title, Price, Rating, Image, asin]
      );
    }
  } else {
    await pool.query(
      "INSERT INTO products (asin, title, price, rating, image, urls) VALUES ($1, $2, $3, $4, $5, $6)",
      [asin, Title, Price, Rating, Image, [URL]]
    );
  }
}

export async function updateProductPriceById(productId: number, newPrice: string) {
  await pool.query(
    "UPDATE products SET price = $1, scraped_at = NOW() WHERE id = $2",
    [newPrice, productId]
  );
}

export async function searchProductsByName(search: string): Promise<Product[]> {
  const res = await pool.query(
    `SELECT * FROM products WHERE LOWER(title) LIKE '%' || $1 || '%' ORDER BY scraped_at DESC`,
    [search.toLowerCase()]
  );
  return res.rows;
}

export async function loadAllProducts(): Promise<Product[]> {
  const res = await pool.query("SELECT * FROM products ORDER BY scraped_at DESC");
  return res.rows;
}

export async function getProductByAsin(asin: string): Promise<Product | undefined> {
  const res = await pool.query("SELECT * FROM products WHERE asin = $1", [asin]);
  return res.rows[0];
}

export async function insertPriceHistory(productId: number, price: string): Promise<void> {
  await pool.query("INSERT INTO product_price_history (product_id, price) VALUES ($1, $2)", [productId, price]);
}

export async function getPriceHistory(productId: number): Promise<PriceHistoryEntry[]> {
  const res = await pool.query("SELECT price, recorded_at FROM product_price_history WHERE product_id = $1 ORDER BY recorded_at ASC", [productId]);
  return res.rows;
}

// Add an association when a user scrapes a product
export async function linkUserToProduct(userId: number, productId: number) {
  await pool.query(
    `INSERT INTO user_scraped_products (user_id, product_id)
     VALUES ($1, $2)
     ON CONFLICT (user_id, product_id) DO NOTHING`, // Prevent duplicates
    [userId, productId]
  );
}

// Get all products scraped by a user
export async function getProductsByUser(userId: number) {
  const res = await pool.query(
    `SELECT p.* FROM products p
     INNER JOIN user_scraped_products usp ON p.id = usp.product_id
     WHERE usp.user_id = $1
     ORDER BY usp.scraped_at DESC`,
    [userId]
  );
  return res.rows;
}

// Get all users who scraped a product
export async function getUsersByProduct(productId: number) {
  const res = await pool.query(
    `SELECT u.* FROM users u
     INNER JOIN user_scraped_products usp ON u.id = usp.user_id
     WHERE usp.product_id = $1
     ORDER BY usp.scraped_at DESC`,
    [productId]
  );
  return res.rows;
}