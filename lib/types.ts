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
  isFeatured: boolean;
  createdAt: string;
  updatedAt: string;
  media: MediaItem[];
}

export interface MediaInput {
  type: MediaType;
  url: string;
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
}
