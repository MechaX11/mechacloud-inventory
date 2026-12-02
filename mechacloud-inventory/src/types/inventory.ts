export type Role = "owner" | "staff";

export type TabKey = "dashboard" | "products" | "logs" | "reports";

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  role: Role;
}

export interface Product {
  id: string;
  game: string;
  sku: string;
  name: string;
  costPrice: number;
  sellPrice: number;
  stock: number;
  minStock: number;
  status: "active" | "inactive";
  imageUrl: string | null;
  updatedAt?: string;
}

export interface StockLog {
  id: string;
  productId?: string | null;
  sku: string;
  productName: string;
  adminName: string;
  type: "IN" | "OUT";
  quantity: number;
  prevStock: number;
  nextStock: number;
  note: string;
  createdAt: string;
}

export interface ProductPayload {
  game: string;
  sku: string;
  name: string;
  costPrice: number;
  sellPrice: number;
  stock: number;
  minStock: number;
  status: "active" | "inactive";
  imageUrl?: string | null;
}
