import axios from "axios";
import * as cheerio from 'cheerio'
import { extractASIN } from "../utils/asin";
import { ProductScrapeResult } from "../types/product";
import logger from '../config/logger'

export async function scrapeAmazonProduct(url: string): Promise<ProductScrapeResult> {
  // logger.info('Scraping product with URL', { url });
  try {
    const headers = { "User-Agent": "Mozilla/5.0 ..." }; // (same as before)
    const { data } = await axios.get(url, { headers });
    const $ = cheerio.load(data);

    const asin = extractASIN(url);
    const title = $("#productTitle").text().trim();
    const price = $("#priceblock_ourprice, #priceblock_dealprice").first().text().trim() || $(".a-price-whole").first().text().trim();
    const rating = $("span.a-icon-alt").first().text().trim();
    const image = $("#imgTagWrapperId img").attr("src") || null;

    if (!asin) return { error: "Invalid or unrecognized ASIN in URL.", asin: "", Title: "", Price: null, Rating: null, Image: null, URL: url };

    return { asin, Title: title || "Not found", Price: price || null, Rating: rating || null, Image: image, URL: url };
  } catch (error) {
    logger.error('Error encountered while scrapping URL ' + url, error)
    return { error: "Unable to fetch product details.", asin: "", Title: "", Price: null, Rating: null, Image: null, URL: url };
  }
}
