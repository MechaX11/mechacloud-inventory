export type Role = "owner" | "staff" | "customer";

export type TabKey = "dashboard" | "products" | "logs" | "reports" | "orders";

export type CustomerTabKey = "shop" | "orders" | "profile";

export type ApprovalStatus = "approved" | "pending" | "rejected";

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  role: Role;
  approvalStatus?: ApprovalStatus;
  phone?: string;
  address?: string;
  favoriteGame?: string;
  favoriteGameId?: string;
}

export interface ProfileUpdatePayload {
  fullName: string;
  phone?: string;
  address?: string;
  favoriteGame?: string;
  favoriteGameId?: string;
}

export interface CustomerOrder {
  id: string;
  orderCode: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  productId?: string | null;
  sku: string;
  productName: string;
  game: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  gameAccountId: string;
  paymentMethod: string;
  note?: string;
  status: "completed" | "pending" | "cancelled";
  createdAt: string;
}

export interface PurchasePayload {
  product: Product;
  quantity: number;
  gameAccountId: string;
  paymentMethod: string;
  customerPhone?: string;
  note?: string;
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
