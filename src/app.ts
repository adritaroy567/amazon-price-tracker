import express from "express";
import path from "path";
import cron from "node-cron";
import dotenv from "dotenv"
import session from 'express-session';

const pgSession = require('connect-pg-simple')(session);

const envFile = `.env.${process.env.NODE_ENV || 'development'}`;
dotenv.config({ path: envFile })

import { loadAllProducts, insertPriceHistory } from "./models/productModel";
import { scrapeAmazonProduct } from "./models/scraper";
import { ensureProductsTable, updateProductPriceById } from "./models/productModel";

import productRoutes from "./routes/productRoutes";
import authRoutes from './routes/authRoutes';

import logger from "./config/logger";
import passport from './config/passport'; // Import your setup

import { sleep } from './utils/sleep'

import pool from './config/db'

const app = express();

app.use(
  session({
    store: new pgSession({
      pool : pool,
      tableName : 'user_sessions',
      createTableIfMissing: true
    }),
    secret: process.env.SESSION_SECRET!,
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false }
  })
);

app.use(passport.initialize());
app.use(passport.session());

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "../public")));

app.use((req, res, next) => {
  res.locals.user = req.user;
  next();
});

app.use(authRoutes);

app.use("/", productRoutes);

cron.schedule("0 * * * *", async () => {
  const products = await loadAllProducts();
  const minDelay = 1000, maxDelay = 5000;
  for (const product of products) {
    const url = product.urls[0];
    const scraped = await scrapeAmazonProduct(url);
    if (scraped && scraped.Price) {
      await insertPriceHistory(product.id, scraped.Price);
      await updateProductPriceById(product.id, scraped.Price)
    }
    const delay = Math.random() * (maxDelay - minDelay) + minDelay;
    await sleep(delay);
  }
});

ensureProductsTable()
  .then(() => {
    app.listen(3000, () => {
      logger.info("Server listening on http://localhost:3000");
    });
  })
  .catch((err) => {
    logger.error("Failed to ensure database table", err);
    process.exit(1);
  });