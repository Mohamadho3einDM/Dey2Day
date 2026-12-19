export type MediaType = "image" | "video";

export interface MediaItem {
  id: string;
  productId: string;
  type: MediaType;
  url: string;
  sortOrder: number;
}

export interface Product {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  bakingDate: string | null;
  bakingHistory: string;
  ingredients: string;
  isArchived: boolean;
  /** Soft delete: gone from the site, kept for old invoices and orders. */
  isDeleted: boolean;
  isFeatured: boolean;
  /** Selling price in whole Toman; 0 means «not for sale». */
  salePrice: number;
  /** Price for each selling unit, e.g. {"عدد": 1000, "باکس۸تایی": 7000}. */
  unitPrices: Record<string, number>;
  unit: string;
  sku: string;
  createdAt: string;
  updatedAt: string;
  media: MediaItem[];
}

export interface MediaInput {
  type: MediaType;
  url: string;
}

export interface JournalInput {
  title: string;
  slug: string;
  publishedAt: string;
  cover: string;
  titleFa: string;
  titleEn: string;
  titleAr: string;
  excerptFa: string;
  excerptEn: string;
  excerptAr: string;
  bodyFa: string;
  bodyEn: string;
  bodyAr: string;
}

export interface ProductInput {
  title: string;
  slug: string;
  description: string;
  category: string;
  bakingDate: string | null;
  bakingHistory: string;
  ingredients: string;
  isArchived: boolean;
  isFeatured: boolean;
  salePrice: number;
  /** Price for each selling unit, e.g. {"عدد": 1000, "باکس۸تایی": 7000}. */
  unitPrices?: Record<string, number>;
  unit: string;
  sku: string;
  media: MediaInput[];
}

export interface CategoryCount {
  category: string;
  count: number;
}

export type ProductStatusFilter = "all" | "active" | "archived";

export interface ProductFilters {
  q?: string;
  category?: string;
  status?: ProductStatusFilter;
  featured?: boolean;
  limit?: number;
  /** Admin views keep products whose category is switched off. */
  includeInactiveCategories?: boolean;
  /** Admin views show soft-deleted products so they can be restored. */
  includeDeleted?: boolean;
}
