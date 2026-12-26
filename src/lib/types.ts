import type { Timestamp } from "firebase/firestore";

export type PublicationStatus = "draft" | "published" | "removed";
export type Availability = "available" | "sold";

export interface ProductImage {
  id: string;
  url: string;
  thumbUrl: string;
  path: string;
  thumbPath: string;
  /** True when this is a standard manufacturer/model image rather than an actual photo. */
  isStock?: boolean;
  /** Image is hot-linked from an external URL (not stored in Firebase Storage). */
  external?: boolean;
}

export interface Product {
  id: string;
  category: string;
  brand: string;
  model: string;
  specs: Record<string, string | number>;
  condition?: string;
  warranty?: string;
  showWarranty?: boolean;
  description?: string;
  images: ProductImage[];
  status: PublicationStatus;
  availability: Availability;
  featured?: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
  publishedAt?: Timestamp | null;
  soldAt?: Timestamp | null;
  removedAt?: Timestamp | null;
  /** Manual display order in the catalogue (ascending). */
  sortOrder?: number;
  /** Manual order within the home-page Featured section (ascending). */
  featuredOrder?: number;
}

export type HistoryAction =
  | "created" | "updated" | "published" | "unpublished" | "sold" | "available"
  | "removed" | "restored" | "featured" | "unfeatured";

export interface HistoryEntry {
  id: string;
  action: HistoryAction;
  at?: Timestamp;
  by?: string | null;
  details?: string | null;
}

export interface ProductStats {
  id: string;
  views: number;
  enquiryClicks: number;
  brand?: string;
  model?: string;
  lastActivityAt?: Timestamp;
}

export interface SiteSettings {
  whatsappNumber: string;
  phone?: string;
  email?: string;
  businessHours?: string;
  address?: string;
}

export type EventType = "product_view" | "whatsapp_click";
export type EnquiryType = "product" | "general" | "similar" | "none";
export type Device = "mobile" | "tablet" | "desktop";

export interface ActivityEvent {
  id: string;
  type: EventType;
  productId?: string | null;
  productName?: string | null;
  category?: string | null;
  enquiryType: EnquiryType;
  device: Device;
  createdAt?: Timestamp;
}
