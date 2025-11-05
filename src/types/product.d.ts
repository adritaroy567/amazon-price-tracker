export interface Product {
  id: number;
  asin: string;
  title: string;
  price: string | null;
  rating: string | null;
  image: string | null;
  urls: string[];
  scraped_at: Date;
}

export interface ProductScrapeResult {
  asin: string;
  Title: string;
  Price: string | null;
  Rating: string | null;
  Image: string | null;
  URL: string;
  error?: string;
}

export interface PriceHistoryEntry {
  price: string;
  recorded_at: Date | string;
}
