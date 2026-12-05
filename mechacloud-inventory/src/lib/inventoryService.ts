import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { SEED_LOGS, SEED_ORDERS, SEED_PRODUCTS } from "@/lib/seedData";
import {
  CustomerOrder,
  Product,
  ProductPayload,
  ProfileUpdatePayload,
  PurchasePayload,
  Role,
  StockLog,
  UserProfile,
} from "@/types/inventory";

const LOCAL_KEY = "mechacloud_inventory_app_v1";

interface LocalStore {
  products: Product[];
  logs: StockLog[];
  orders?: CustomerOrder[];
  customerProfiles?: Record<string, UserProfile>;
}

function readLocal(): LocalStore {
  if (typeof window === "undefined") {
    return {
      products: SEED_PRODUCTS,
      logs: SEED_LOGS,
      orders: SEED_ORDERS,
      customerProfiles: {},
    };
  }
  try {
    const raw = window.localStorage.getItem(LOCAL_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LocalStore;
      return {
        products: parsed.products || JSON.parse(JSON.stringify(SEED_PRODUCTS)),
        logs: parsed.logs || JSON.parse(JSON.stringify(SEED_LOGS)),
        orders: parsed.orders || JSON.parse(JSON.stringify(SEED_ORDERS)),
        customerProfiles: parsed.customerProfiles || {},
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    products: JSON.parse(JSON.stringify(SEED_PRODUCTS)),
    logs: JSON.parse(JSON.stringify(SEED_LOGS)),
    orders: JSON.parse(JSON.stringify(SEED_ORDERS)),
    customerProfiles: {},
  };
}

function writeLocal(store: LocalStore) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_KEY, JSON.stringify(store));
  } catch {
    // ignore storage errors
  }
}

export function resetLocalDemoData(): LocalStore {
  const fresh: LocalStore = {
    products: JSON.parse(JSON.stringify(SEED_PRODUCTS)),
    logs: JSON.parse(JSON.stringify(SEED_LOGS)),
    orders: JSON.parse(JSON.stringify(SEED_ORDERS)),
    customerProfiles: {},
  };
  writeLocal(fresh);
  return fresh;
}

function mapDbProduct(row: Record<string, unknown>): Product {
  return {
    id: String(row.id),
    game: String(row.game),
    sku: String(row.sku),
    name: String(row.name),
    costPrice: Number(row.cost_price ?? 0),
    sellPrice: Number(row.sell_price ?? 0),
    stock: Number(row.stock ?? 0),
    minStock: Number(row.min_stock ?? 15),
    status: row.status === "inactive" ? "inactive" : "active",
    imageUrl: row.image_url ? String(row.image_url) : null,
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

function mapDbLog(row: Record<string, unknown>): StockLog {
  return {
    id: String(row.id),
    productId: row.product_id ? String(row.product_id) : null,
    sku: String(row.sku),
    productName: String(row.product_name),
    adminName: String(row.admin_name),
    type: row.type === "OUT" ? "OUT" : "IN",
    quantity: Number(row.quantity ?? 0),
    prevStock: Number(row.prev_stock ?? 0),
    nextStock: Number(row.next_stock ?? 0),
    note: String(row.note ?? ""),
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}

function mapDbOrder(row: Record<string, unknown>): CustomerOrder {
  const statusVal = String(row.status || "completed");
  const status: CustomerOrder["status"] =
    statusVal === "pending"
      ? "pending"
      : statusVal === "cancelled"
      ? "cancelled"
      : "completed";
  return {
    id: String(row.id),
    orderCode: String(row.order_code),
    customerId: row.customer_id ? String(row.customer_id) : "",
    customerName: String(row.customer_name || ""),
    customerEmail: String(row.customer_email || ""),
    customerPhone: row.customer_phone ? String(row.customer_phone) : undefined,
    productId: row.product_id ? String(row.product_id) : null,
    sku: String(row.sku),
    productName: String(row.product_name),
    game: String(row.game),
    quantity: Number(row.quantity ?? 1),
    unitPrice: Number(row.unit_price ?? 0),
    totalPrice: Number(row.total_price ?? 0),
    gameAccountId: String(row.game_account_id || ""),
    paymentMethod: String(row.payment_method || "QRIS"),
    note: row.note ? String(row.note) : undefined,
    status,
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}

export async function getCurrentUserProfile(): Promise<UserProfile | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session?.user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", session.user.id)
    .maybeSingle();

  const rawRole = profile?.role || session.user.user_metadata?.role;
  const role: Role =
    rawRole === "owner"
      ? "owner"
      : rawRole === "customer"
      ? "customer"
      : "staff";
  const fullName =
    profile?.full_name ||
    session.user.user_metadata?.full_name ||
    session.user.email?.split("@")[0] ||
    "Pengguna";

  const approvalRaw = profile?.approval_status;
  const approvalStatus: UserProfile["approvalStatus"] =
    approvalRaw === "pending"
      ? "pending"
      : approvalRaw === "rejected"
      ? "rejected"
      : "approved";

  return {
    id: session.user.id,
    fullName,
    email: session.user.email || "",
    role,
    approvalStatus,
    phone: profile?.phone || "",
    address: profile?.address || "",
    favoriteGame: profile?.favorite_game || "",
    favoriteGameId: profile?.favorite_game_id || "",
  };
}

export async function requestOwnerApprovalEmail(
  email: string,
  fullName?: string
): Promise<{ sent: boolean; reason?: string }> {
  const res = await fetch("/api/owner-approval/request", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, fullName }),
  });
  return (await res.json()) as { sent: boolean; reason?: string };
}

export function getLocalUserProfile(fallback: UserProfile): UserProfile {
  const store = readLocal();
  const saved = store.customerProfiles?.[fallback.id];
  return saved ? { ...fallback, ...saved } : fallback;
}

export async function updateUserProfile(
  user: UserProfile,
  payload: ProfileUpdatePayload
): Promise<UserProfile> {
  const updated: UserProfile = {
    ...user,
    fullName: payload.fullName.trim() || user.fullName,
    phone: payload.phone?.trim() || "",
    address: payload.address?.trim() || "",
    favoriteGame: payload.favoriteGame?.trim() || "",
    favoriteGameId: payload.favoriteGameId?.trim() || "",
  };

  if (!isSupabaseConfigured || !supabase) {
    const store = readLocal();
    const profiles = store.customerProfiles || {};
    profiles[user.id] = updated;
    store.customerProfiles = profiles;
    writeLocal(store);
    return updated;
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: updated.fullName,
      phone: updated.phone || null,
      address: updated.address || null,
      favorite_game: updated.favoriteGame || null,
      favorite_game_id: updated.favoriteGameId || null,
    })
    .eq("id", user.id);

  if (error) throw error;
  return updated;
}

export async function fetchOrders(user: UserProfile): Promise<CustomerOrder[]> {
  if (!isSupabaseConfigured || !supabase) {
    const store = readLocal();
    const all = store.orders || [];
    if (user.role === "customer") {
      return all.filter((o) => o.customerId === user.id);
    }
    return all;
  }

  let query = supabase
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);

  if (user.role === "customer") {
    query = query.eq("customer_id", user.id);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data || []).map((r) => mapDbOrder(r as Record<string, unknown>));
}

export async function purchaseProduct(
  payload: PurchasePayload,
  user: UserProfile
): Promise<{ product: Product; log: StockLog; order: CustomerOrder }> {
  const { product, quantity, gameAccountId, paymentMethod, customerPhone, note } =
    payload;

  if (quantity <= 0 || !Number.isInteger(quantity)) {
    throw new Error("Jumlah pembelian harus berupa bilangan bulat minimal 1.");
  }
  if (!gameAccountId.trim()) {
    throw new Error("ID Akun Game / Server wajib diisi.");
  }
  if (product.status !== "active") {
    throw new Error("Produk sedang tidak tersedia untuk dibeli.");
  }

  if (!isSupabaseConfigured || !supabase) {
    const store = readLocal();
    const currentProduct =
      store.products.find((p) => p.id === product.id) || product;
    if (currentProduct.stock < quantity) {
      throw new Error(
        `Stok tidak mencukupi. Tersisa ${currentProduct.stock} unit.`
      );
    }

    const nextStock = currentProduct.stock - quantity;
    const now = new Date().toISOString();
    const orderCode = `ORD-${now.slice(0, 10).replace(/-/g, "")}-${Math.random()
      .toString(36)
      .substring(2, 8)
      .toUpperCase()}`;

    const updatedProduct: Product = {
      ...currentProduct,
      stock: nextStock,
      updatedAt: now,
    };

    const log: StockLog = {
      id: `l-${Date.now()}`,
      productId: currentProduct.id,
      sku: currentProduct.sku,
      productName: currentProduct.name,
      adminName: `${user.fullName} (Pelanggan)`,
      type: "OUT",
      quantity,
      prevStock: currentProduct.stock,
      nextStock,
      note: `Pembelian #${orderCode} — ID Game: ${gameAccountId.trim()} (${paymentMethod})`,
      createdAt: now,
    };

    const order: CustomerOrder = {
      id: `ord-${Date.now()}`,
      orderCode,
      customerId: user.id,
      customerName: user.fullName,
      customerEmail: user.email,
      customerPhone: customerPhone?.trim() || user.phone || "",
      productId: currentProduct.id,
      sku: currentProduct.sku,
      productName: currentProduct.name,
      game: currentProduct.game,
      quantity,
      unitPrice: currentProduct.sellPrice,
      totalPrice: currentProduct.sellPrice * quantity,
      gameAccountId: gameAccountId.trim(),
      paymentMethod,
      note: note?.trim() || "",
      status: "completed",
      createdAt: now,
    };

    store.products = store.products.map((p) =>
      p.id === currentProduct.id ? updatedProduct : p
    );
    store.logs = [log, ...store.logs];
    store.orders = [order, ...(store.orders || [])];
    writeLocal(store);

    return { product: updatedProduct, log, order };
  }

  const { data: orderData, error: rpcErr } = await supabase.rpc(
    "purchase_product",
    {
      p_product_id: product.id,
      p_quantity: quantity,
      p_game_account_id: gameAccountId.trim(),
      p_payment_method: paymentMethod,
      p_note: note?.trim() || null,
      p_customer_phone: customerPhone?.trim() || user.phone || null,
    }
  );

  if (rpcErr) throw rpcErr;

  const order = mapDbOrder(orderData as Record<string, unknown>);
  const [prodRes, logRes] = await Promise.all([
    supabase.from("products").select("*").eq("id", product.id).single(),
    supabase
      .from("stock_logs")
      .select("*")
      .eq("product_id", product.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  const updatedProduct = prodRes.data
    ? mapDbProduct(prodRes.data as Record<string, unknown>)
    : { ...product, stock: Math.max(0, product.stock - quantity) };

  const log: StockLog = logRes.data
    ? mapDbLog(logRes.data as Record<string, unknown>)
    : {
        id: `l-${Date.now()}`,
        productId: product.id,
        sku: product.sku,
        productName: product.name,
        adminName: `${user.fullName} (Pelanggan)`,
        type: "OUT",
        quantity,
        prevStock: product.stock,
        nextStock: updatedProduct.stock,
        note: `Pembelian #${order.orderCode} — ID Game: ${gameAccountId.trim()}`,
        createdAt: order.createdAt,
      };

  return { product: updatedProduct, log, order };
}

export async function signInSupabase(email: string, password: string) {
  if (!supabase) throw new Error("Supabase belum dikonfigurasi.");
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return getCurrentUserProfile();
}

export async function signUpSupabase(
  fullName: string,
  email: string,
  password: string,
  role: Role
) {
  if (!supabase) throw new Error("Supabase belum dikonfigurasi.");
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName, role },
    },
  });
  if (error) throw error;
  if (!data.session) {
    return { needsConfirmation: true, profile: null };
  }
  const profile = await getCurrentUserProfile();
  return { needsConfirmation: false, profile };
}

export async function signOutSupabase() {
  if (!supabase) return;
  await supabase.auth.signOut();
}

export async function fetchInventoryData(): Promise<{
  products: Product[];
  logs: StockLog[];
}> {
  if (!isSupabaseConfigured || !supabase) {
    return readLocal();
  }

  const [prodRes, logRes] = await Promise.all([
    supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase
      .from("stock_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200),
  ]);

  if (prodRes.error) throw prodRes.error;
  if (logRes.error) throw logRes.error;

  return {
    products: (prodRes.data || []).map((r) =>
      mapDbProduct(r as Record<string, unknown>)
    ),
    logs: (logRes.data || []).map((r) =>
      mapDbLog(r as Record<string, unknown>)
    ),
  };
}

export async function uploadProductImage(file: File): Promise<string> {
  if (!isSupabaseConfigured || !supabase) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("Gagal membaca file gambar"));
      reader.readAsDataURL(file);
    });
  }

  const safeName = file.name.toLowerCase().replace(/[^a-z0-9._-]/g, "-");
  const filePath = `${Date.now()}-${safeName}`;
  const { error: uploadError } = await supabase.storage
    .from("product-images")
    .upload(filePath, file, { upsert: true });

  if (uploadError) throw uploadError;

  const { data } = supabase.storage
    .from("product-images")
    .getPublicUrl(filePath);
  return data.publicUrl;
}

export async function createProductRecord(
  payload: ProductPayload,
  user: UserProfile
): Promise<{ product: Product; log: StockLog }> {
  const adminLabel = `${user.fullName} (${
    user.role === "owner" ? "Owner" : "Staff"
  })`;

  if (!isSupabaseConfigured || !supabase) {
    const store = readLocal();
    const product: Product = {
      id: `p-${Date.now()}`,
      game: payload.game,
      sku: payload.sku.toUpperCase(),
      name: payload.name,
      costPrice: payload.costPrice,
      sellPrice: payload.sellPrice,
      stock: payload.stock,
      minStock: payload.minStock,
      status: payload.status,
      imageUrl: payload.imageUrl || null,
      updatedAt: new Date().toISOString(),
    };
    const log: StockLog = {
      id: `l-${Date.now()}`,
      productId: product.id,
      sku: product.sku,
      productName: product.name,
      adminName: adminLabel,
      type: "IN",
      quantity: Math.max(product.stock, 1),
      prevStock: 0,
      nextStock: product.stock,
      note: "Stok awal produk baru ditambahkan",
      createdAt: new Date().toISOString(),
    };
    store.products.unshift(product);
    if (product.stock > 0) store.logs.unshift(log);
    writeLocal(store);
    return { product, log };
  }

  const { data, error } = await supabase
    .from("products")
    .insert({
      game: payload.game,
      sku: payload.sku.toUpperCase(),
      name: payload.name,
      cost_price: payload.costPrice,
      sell_price: payload.sellPrice,
      stock: payload.stock,
      min_stock: payload.minStock,
      status: payload.status,
      image_url: payload.imageUrl || null,
    })
    .select()
    .single();

  if (error) throw error;
  const product = mapDbProduct(data as Record<string, unknown>);

  let log: StockLog = {
    id: `l-${Date.now()}`,
    productId: product.id,
    sku: product.sku,
    productName: product.name,
    adminName: adminLabel,
    type: "IN",
    quantity: product.stock,
    prevStock: 0,
    nextStock: product.stock,
    note: "Stok awal produk baru ditambahkan",
    createdAt: new Date().toISOString(),
  };

  if (product.stock > 0) {
    const { data: logData, error: logErr } = await supabase
      .from("stock_logs")
      .insert({
        product_id: product.id,
        sku: product.sku,
        product_name: product.name,
        admin_id: user.id,
        admin_name: adminLabel,
        type: "IN",
        quantity: product.stock,
        prev_stock: 0,
        next_stock: product.stock,
        note: "Stok awal produk baru ditambahkan",
      })
      .select()
      .single();
    if (!logErr && logData) {
      log = mapDbLog(logData as Record<string, unknown>);
    }
  }

  return { product, log };
}

export async function updateProductRecord(
  id: string,
  prevProduct: Product,
  payload: ProductPayload,
  user: UserProfile
): Promise<{ product: Product; log: StockLog | null }> {
  const adminLabel = `${user.fullName} (${
    user.role === "owner" ? "Owner" : "Staff"
  })`;
  const diff = payload.stock - prevProduct.stock;

  if (!isSupabaseConfigured || !supabase) {
    const store = readLocal();
    const updated: Product = {
      ...prevProduct,
      game: payload.game,
      sku: payload.sku.toUpperCase(),
      name: payload.name,
      costPrice: payload.costPrice,
      sellPrice: payload.sellPrice,
      stock: payload.stock,
      minStock: payload.minStock,
      status: payload.status,
      imageUrl:
        payload.imageUrl !== undefined
          ? payload.imageUrl
          : prevProduct.imageUrl,
      updatedAt: new Date().toISOString(),
    };
    store.products = store.products.map((p) => (p.id === id ? updated : p));

    let log: StockLog | null = null;
    if (diff !== 0) {
      log = {
        id: `l-${Date.now()}`,
        productId: id,
        sku: updated.sku,
        productName: updated.name,
        adminName: adminLabel,
        type: diff > 0 ? "IN" : "OUT",
        quantity: Math.abs(diff),
        prevStock: prevProduct.stock,
        nextStock: updated.stock,
        note: "Penyesuaian stok via Edit Produk",
        createdAt: new Date().toISOString(),
      };
      store.logs.unshift(log);
    }
    writeLocal(store);
    return { product: updated, log };
  }

  const { data, error } = await supabase
    .from("products")
    .update({
      game: payload.game,
      sku: payload.sku.toUpperCase(),
      name: payload.name,
      cost_price: payload.costPrice,
      sell_price: payload.sellPrice,
      stock: payload.stock,
      min_stock: payload.minStock,
      status: payload.status,
      image_url:
        payload.imageUrl !== undefined
          ? payload.imageUrl
          : prevProduct.imageUrl,
    })
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  const updated = mapDbProduct(data as Record<string, unknown>);

  let log: StockLog | null = null;
  if (diff !== 0) {
    const { data: logData } = await supabase
      .from("stock_logs")
      .insert({
        product_id: updated.id,
        sku: updated.sku,
        product_name: updated.name,
        admin_id: user.id,
        admin_name: adminLabel,
        type: diff > 0 ? "IN" : "OUT",
        quantity: Math.abs(diff),
        prev_stock: prevProduct.stock,
        next_stock: updated.stock,
        note: "Penyesuaian stok via Edit Produk",
      })
      .select()
      .single();
    if (logData) log = mapDbLog(logData as Record<string, unknown>);
  }

  return { product: updated, log };
}

export async function mutateProductStock(
  product: Product,
  type: "IN" | "OUT",
  quantity: number,
  note: string,
  user: UserProfile
): Promise<{ product: Product; log: StockLog }> {
  const nextStock =
    type === "IN" ? product.stock + quantity : product.stock - quantity;
  if (nextStock < 0) {
    throw new Error(
      `Jumlah keluar (${quantity}) melebihi stok tersedia (${product.stock}).`
    );
  }

  const adminLabel = `${user.fullName} (${
    user.role === "owner" ? "Owner" : "Staff"
  })`;

  if (!isSupabaseConfigured || !supabase) {
    const store = readLocal();
    const updated: Product = {
      ...product,
      stock: nextStock,
      updatedAt: new Date().toISOString(),
    };
    const log: StockLog = {
      id: `l-${Date.now()}`,
      productId: product.id,
      sku: product.sku,
      productName: product.name,
      adminName: adminLabel,
      type,
      quantity,
      prevStock: product.stock,
      nextStock,
      note,
      createdAt: new Date().toISOString(),
    };
    store.products = store.products.map((p) =>
      p.id === product.id ? updated : p
    );
    store.logs.unshift(log);
    writeLocal(store);
    return { product: updated, log };
  }

  const { data: prodData, error: prodErr } = await supabase
    .from("products")
    .update({ stock: nextStock })
    .eq("id", product.id)
    .select()
    .single();
  if (prodErr) throw prodErr;

  const { data: logData, error: logErr } = await supabase
    .from("stock_logs")
    .insert({
      product_id: product.id,
      sku: product.sku,
      product_name: product.name,
      admin_id: user.id,
      admin_name: adminLabel,
      type,
      quantity,
      prev_stock: product.stock,
      next_stock: nextStock,
      note,
    })
    .select()
    .single();
  if (logErr) throw logErr;

  return {
    product: mapDbProduct(prodData as Record<string, unknown>),
    log: mapDbLog(logData as Record<string, unknown>),
  };
}

export async function deleteProductRecord(id: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const store = readLocal();
    store.products = store.products.filter((p) => p.id !== id);
    writeLocal(store);
    return;
  }

  const { error } = await supabase.from("products").delete().eq("id", id);
  if (error) throw error;
}
