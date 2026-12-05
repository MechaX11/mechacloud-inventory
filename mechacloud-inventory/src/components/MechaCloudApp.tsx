"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  Box,
  ClipboardList,
  Download,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Printer,
  RefreshCw,
  Search,
  ShoppingBag,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import {
  CustomerOrder,
  Product,
  ProductPayload,
  ProfileUpdatePayload,
  PurchasePayload,
  Role,
  StockLog,
  TabKey,
  UserProfile,
} from "@/types/inventory";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import {
  createProductRecord,
  deleteProductRecord,
  fetchInventoryData,
  fetchOrders,
  getCurrentUserProfile,
  getLocalUserProfile,
  mutateProductStock,
  purchaseProduct,
  requestOwnerApprovalEmail,
  resetLocalDemoData,
  signOutSupabase,
  updateProductRecord,
  updateUserProfile,
} from "@/lib/inventoryService";
import {
  downloadCSV,
  formatDateTime,
  formatRp,
  GAME_META,
  getDefaultGameImage,
} from "@/lib/seedData";
import CustomerPortal from "@/components/CustomerPortal";
import LoginView from "@/components/LoginView";
import ProductModal from "@/components/ProductModal";
import StockModal from "@/components/StockModal";

const DEMO_USERS: Record<Role, UserProfile> = {
  owner: {
    id: "demo-owner",
    fullName: "Rifaldo Firmansyah",
    email: "owner@mechadigital.co.id",
    role: "owner",
  },
  staff: {
    id: "demo-staff",
    fullName: "Nadia Putri",
    email: "staff@mechadigital.co.id",
    role: "staff",
  },
  customer: {
    id: "demo-customer",
    fullName: "Bagas Pratama",
    email: "pelanggan@mechadigital.co.id",
    role: "customer",
    phone: "081234567890",
    address: "Jakarta Selatan",
    favoriteGame: "Mobile Legends",
    favoriteGameId: "123456789 (2045)",
  },
};

const TAB_META: Record<TabKey, { title: string; subtitle: string }> = {
  dashboard: {
    title: "Dashboard Analitik",
    subtitle:
      "Monitoring stok produk top-up game PT Mecha Digital Nusantara secara real-time",
  },
  products: {
    title: "Manajemen Produk & Stok",
    subtitle:
      "CRUD katalog top-up game, harga modal/jual, Cloud Storage, dan mutasi stok",
  },
  orders: {
    title: "Pesanan Pelanggan",
    subtitle:
      "Daftar transaksi pembelian pelanggan yang otomatis memotong stok inventori",
  },
  logs: {
    title: "Riwayat Mutasi Stok",
    subtitle:
      "Audit trail lengkap setiap penambahan (IN) dan pengurangan (OUT) stok",
  },
  reports: {
    title: "Laporan Inventori",
    subtitle:
      "Rekap valuasi modal, potensi margin per game, serta export CSV dan PDF",
  },
};

function getStockStatus(p: Product) {
  if (p.stock === 0)
    return {
      key: "OUT" as const,
      label: "Habis",
      cls: "bg-red-500/15 text-red-400 border border-red-500/30",
    };
  if (p.stock < p.minStock)
    return {
      key: "LOW" as const,
      label: "Menipis",
      cls: "bg-amber-500/15 text-amber-400 border border-amber-500/30",
    };
  return {
    key: "SAFE" as const,
    label: "Aman",
    cls: "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30",
  };
}

export default function MechaCloudApp() {
  const [initializing, setInitializing] = useState(true);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [tab, setTab] = useState<TabKey>("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [logs, setLogs] = useState<StockLog[]>([]);
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  // Filters
  const [search, setSearch] = useState("");
  const [gameFilter, setGameFilter] = useState("ALL");
  const [stockFilter, setStockFilter] = useState("ALL");
  const [logSearch, setLogSearch] = useState("");
  const [logTypeFilter, setLogTypeFilter] = useState("ALL");

  // Modals
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [stockModalProduct, setStockModalProduct] = useState<Product | null>(
    null
  );
  const [stockModalType, setStockModalType] = useState<"IN" | "OUT">("IN");
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  // Toast
  const [toast, setToast] = useState<{
    id: number;
    text: string;
    tone: "success" | "warning" | "error";
  } | null>(null);

  const showToast = useCallback(
    (text: string, tone: "success" | "warning" | "error" = "success") => {
      const id = Date.now();
      setToast({ id, text, tone });
      setTimeout(() => {
        setToast((cur) => (cur?.id === id ? null : cur));
      }, 3000);
    },
    []
  );

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoadingData(true);
    try {
      const [data, orderList] = await Promise.all([
        fetchInventoryData(),
        fetchOrders(user),
      ]);
      setProducts(data.products);
      setLogs(data.logs);
      setOrders(orderList);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal memuat data inventori.",
        "error"
      );
    } finally {
      setLoadingData(false);
    }
  }, [user, showToast]);

  useEffect(() => {
    let active = true;
    async function boot() {
      if (isSupabaseConfigured && supabase) {
        const profile = await getCurrentUserProfile();
        if (active) {
          setUser(profile);
          setInitializing(false);
        }
      } else {
        if (active) {
          setUser(DEMO_USERS.owner);
          setInitializing(false);
        }
      }
    }
    boot();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!user) return;
    let active = true;
    Promise.all([fetchInventoryData(), fetchOrders(user)])
      .then(([data, orderList]) => {
        if (!active) return;
        setProducts(data.products);
        setLogs(data.logs);
        setOrders(orderList);
      })
      .catch((err) => {
        if (!active) return;
        showToast(
          err instanceof Error ? err.message : "Gagal memuat data inventori.",
          "error"
        );
      });
    return () => {
      active = false;
    };
  }, [user, showToast]);

  // Computed metrics
  const metrics = useMemo(() => {
    const activeSkus = products.filter((p) => p.status === "active").length;
    const totalStock = products.reduce((s, p) => s + p.stock, 0);
    const lowStockProducts = products.filter((p) => p.stock < p.minStock);
    const totalCost = products.reduce((s, p) => s + p.costPrice * p.stock, 0);
    const totalSell = products.reduce((s, p) => s + p.sellPrice * p.stock, 0);
    const totalMargin = totalSell - totalCost;
    const avgMarginPct =
      totalCost > 0 ? ((totalMargin / totalCost) * 100).toFixed(1) : "0.0";

    const byGameMap: Record<
      string,
      { game: string; skus: number; stock: number; cost: number; sell: number }
    > = {};
    for (const p of products) {
      if (!byGameMap[p.game]) {
        byGameMap[p.game] = {
          game: p.game,
          skus: 0,
          stock: 0,
          cost: 0,
          sell: 0,
        };
      }
      byGameMap[p.game].skus += 1;
      byGameMap[p.game].stock += p.stock;
      byGameMap[p.game].cost += p.costPrice * p.stock;
      byGameMap[p.game].sell += p.sellPrice * p.stock;
    }
    const byGameStock = Object.values(byGameMap).sort(
      (a, b) => b.stock - a.stock
    );
    const byGameCost = Object.values(byGameMap).sort((a, b) => b.cost - a.cost);
    const maxGameStock = Math.max(...byGameStock.map((g) => g.stock), 1);

    const inCount = logs.filter((l) => l.type === "IN").length;
    const outCount = logs.filter((l) => l.type === "OUT").length;

    return {
      activeSkus,
      totalStock,
      lowStockProducts,
      totalCost,
      totalSell,
      totalMargin,
      avgMarginPct,
      byGameStock,
      byGameCost,
      maxGameStock,
      inCount,
      outCount,
    };
  }, [products, logs]);

  const gameList = useMemo(
    () => [...new Set(products.map((p) => p.game))].sort(),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.game.toLowerCase().includes(q);
      const matchG = gameFilter === "ALL" || p.game === gameFilter;
      const st = getStockStatus(p).key;
      const matchS =
        stockFilter === "ALL" ||
        (stockFilter === "LOW" ? st === "LOW" || st === "OUT" : st === stockFilter);
      return matchQ && matchG && matchS;
    });
  }, [products, search, gameFilter, stockFilter]);

  const filteredLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    return logs.filter((l) => {
      const matchQ =
        !q ||
        l.productName.toLowerCase().includes(q) ||
        l.sku.toLowerCase().includes(q) ||
        l.adminName.toLowerCase().includes(q) ||
        l.note.toLowerCase().includes(q);
      const matchT = logTypeFilter === "ALL" || l.type === logTypeFilter;
      return matchQ && matchT;
    });
  }, [logs, logSearch, logTypeFilter]);

  // Handlers
  async function handleSaveProduct(
    payload: ProductPayload,
    editing: Product | null
  ) {
    if (!user) return;
    if (editing) {
      const { product, log } = await updateProductRecord(
        editing.id,
        editing,
        payload,
        user
      );
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? product : p))
      );
      if (log) setLogs((prev) => [log, ...prev]);
      showToast(`Produk ${product.sku} berhasil diperbarui`);
    } else {
      const { product, log } = await createProductRecord(payload, user);
      setProducts((prev) => [product, ...prev]);
      if (product.stock > 0) setLogs((prev) => [log, ...prev]);
      showToast(`Produk baru ${product.sku} tersimpan`);
    }
  }

  async function handleStockMutate(
    product: Product,
    type: "IN" | "OUT",
    quantity: number,
    note: string
  ) {
    if (!user) return;
    const { product: updated, log } = await mutateProductStock(
      product,
      type,
      quantity,
      note,
      user
    );
    setProducts((prev) =>
      prev.map((p) => (p.id === updated.id ? updated : p))
    );
    setLogs((prev) => [log, ...prev]);
    showToast(
      `Stok ${updated.sku} ${
        type === "IN" ? "ditambah +" : "dikurangi -"
      }${quantity} unit`
    );
  }

  async function handleConfirmDelete() {
    if (!deleteTarget || !user) return;
    if (user.role !== "owner") {
      showToast("Akses ditolak: Hanya Owner yang dapat menghapus produk", "error");
      return;
    }
    try {
      await deleteProductRecord(deleteTarget.id);
      setProducts((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      showToast(`Produk ${deleteTarget.sku} berhasil dihapus`, "warning");
      setDeleteTarget(null);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal menghapus produk.",
        "error"
      );
    }
  }

  async function handleLogout() {
    if (isSupabaseConfigured) {
      await signOutSupabase();
    }
    setUser(null);
    setMobileMenuOpen(false);
  }

  async function handlePurchase(payload: PurchasePayload) {
    if (!user) return;
    const { product, log, order } = await purchaseProduct(payload, user);
    setProducts((prev) =>
      prev.map((p) => (p.id === product.id ? product : p))
    );
    setLogs((prev) => [log, ...prev]);
    setOrders((prev) => [order, ...prev]);
    showToast(
      `Pembelian ${order.orderCode} berhasil! Stok ${product.sku} berkurang ${payload.quantity} unit.`
    );
  }

  async function handleUpdateProfile(payload: ProfileUpdatePayload) {
    if (!user) return;
    const updated = await updateUserProfile(user, payload);
    setUser(updated);
    showToast("Profil pelanggan berhasil disimpan");
  }

  function handleSwitchDemoRole(role: Role) {
    const base = DEMO_USERS[role];
    const resolved =
      role === "customer" ? getLocalUserProfile(base) : base;
    setUser(resolved);
    setMobileMenuOpen(false);
    showToast(
      `Beralih ke mode ${
        role === "customer"
          ? "Pelanggan"
          : role === "owner"
          ? "Owner"
          : "Staff"
      }`
    );
  }

  function handleExportProductsCSV() {
    const headers = [
      "SKU",
      "Game",
      "Nama Produk",
      "Harga Modal (Rp)",
      "Harga Jual (Rp)",
      "Margin (Rp)",
      "Stok",
      "Min Alert",
      "Status",
    ];
    const rows = products.map((p) => [
      p.sku,
      p.game,
      p.name,
      p.costPrice,
      p.sellPrice,
      p.sellPrice - p.costPrice,
      p.stock,
      p.minStock,
      p.status,
    ]);
    downloadCSV("mechacloud-produk-stok.csv", headers, rows);
    showToast("Laporan Produk & Stok (.csv) berhasil diunduh");
  }

  function handleExportLogsCSV() {
    const headers = [
      "Waktu",
      "Admin",
      "SKU",
      "Produk",
      "Tipe",
      "Jumlah",
      "Stok Sebelum",
      "Stok Sesudah",
      "Catatan",
    ];
    const rows = logs.map((l) => [
      formatDateTime(l.createdAt),
      l.adminName,
      l.sku,
      l.productName,
      l.type,
      l.quantity,
      l.prevStock,
      l.nextStock,
      l.note,
    ]);
    downloadCSV("mechacloud-riwayat-mutasi.csv", headers, rows);
    showToast("Riwayat Mutasi Stok (.csv) berhasil diunduh");
  }

  function handlePrintPDF() {
    setTab("reports");
    setTimeout(() => window.print(), 180);
  }

  function handleResetDemo() {
    const fresh = resetLocalDemoData();
    setProducts(fresh.products);
    setLogs(fresh.logs);
    setOrders(fresh.orders || []);
    showToast("Data demo dikembalikan ke kondisi awal");
  }

  if (initializing) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0b1120] text-slate-400 text-sm">
        Memuat MechaCloud Inventory...
      </div>
    );
  }

  if (!user) {
    return (
      <LoginView
        onSuccess={(profile) => {
          setUser(profile);
          showToast(`Selamat datang, ${profile.fullName}`);
        }}
        onDemoLogin={(role) => {
          const base = DEMO_USERS[role];
          setUser(role === "customer" ? getLocalUserProfile(base) : base);
          showToast(
            `Masuk sebagai ${base.fullName} (${
              role === "customer"
                ? "Pelanggan"
                : role === "owner"
                ? "Owner"
                : "Staff"
            })`
          );
        }}
      />
    );
  }

  if (user.role === "owner" && user.approvalStatus && user.approvalStatus !== "approved") {
    const isRejected = user.approvalStatus === "rejected";
    return (
      <div className="min-h-screen w-full flex items-center justify-center p-4 bg-[#0b1120] text-slate-100">
        {toast && (
          <div className="no-print fixed bottom-4 right-4 z-50 bg-[#131c31] border border-[#24324d] rounded-lg px-4 py-2.5 shadow-xl flex items-center gap-2.5 text-xs">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                toast.tone === "error"
                  ? "bg-red-400"
                  : toast.tone === "warning"
                  ? "bg-amber-400"
                  : "bg-emerald-400"
              }`}
            />
            <span className="text-slate-100 font-medium">{toast.text}</span>
          </div>
        )}
        <div className="w-full max-w-md bg-[#131c31] border border-[#24324d] rounded-2xl p-6 sm:p-8 shadow-xl space-y-5 text-center">
          <div
            className={`w-12 h-12 rounded-xl mx-auto flex items-center justify-center ${
              isRejected
                ? "bg-red-500/15 text-red-400 border border-red-500/30"
                : "bg-amber-500/15 text-amber-400 border border-amber-500/30"
            }`}
          >
            <Box className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h1 className="text-lg font-bold text-slate-50">
              {isRejected
                ? "Permintaan Akun Owner Ditolak"
                : "Menunggu Persetujuan Owner"}
            </h1>
            <p className="text-xs text-slate-400 leading-relaxed">
              {isRejected
                ? `Pendaftaran akun Owner untuk ${user.email} telah ditolak oleh Owner utama.`
                : `Akun ${user.fullName} (${user.email}) terdaftar sebagai Owner dan sedang menunggu verifikasi persetujuan dari email Owner utama.`}
            </p>
          </div>
          <div className="flex flex-col gap-2.5 pt-2">
            {!isRejected && (
              <>
                <button
                  type="button"
                  onClick={async () => {
                    const refreshed = await getCurrentUserProfile();
                    if (refreshed) {
                      setUser(refreshed);
                      showToast(
                        refreshed.approvalStatus === "approved"
                          ? "Akun Owner telah disetujui!"
                          : "Status masih menunggu persetujuan.",
                        refreshed.approvalStatus === "approved"
                          ? "success"
                          : "warning"
                      );
                    }
                  }}
                  className="w-full py-2.5 rounded-lg text-xs font-semibold bg-blue-500 hover:bg-blue-600 text-white cursor-pointer"
                >
                  Cek Status Persetujuan
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const res = await requestOwnerApprovalEmail(
                      user.email,
                      user.fullName
                    );
                    showToast(
                      res.sent
                        ? "Email persetujuan berhasil dikirim ulang ke Owner utama."
                        : res.reason || "Gagal mengirim email persetujuan.",
                      res.sent ? "success" : "error"
                    );
                  }}
                  className="w-full py-2.5 rounded-lg text-xs font-semibold bg-[#1a2540] border border-[#24324d] hover:bg-[#223052] text-slate-200 cursor-pointer"
                >
                  Kirim Ulang Email Persetujuan
                </button>
              </>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="w-full py-2.5 rounded-lg text-xs font-medium bg-[#0b1120] border border-[#24324d] text-slate-400 hover:text-red-300 cursor-pointer"
            >
              Keluar / Ganti Akun
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (user.role === "customer") {
    return (
      <>
        {toast && (
          <div className="no-print fixed bottom-4 right-4 z-50 bg-[#131c31] border border-[#24324d] rounded-lg px-4 py-2.5 shadow-xl flex items-center gap-2.5 text-xs">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                toast.tone === "error"
                  ? "bg-red-400"
                  : toast.tone === "warning"
                  ? "bg-amber-400"
                  : "bg-emerald-400"
              }`}
            />
            <span className="text-slate-100 font-medium">{toast.text}</span>
          </div>
        )}
        <CustomerPortal
          user={user}
          products={products}
          orders={orders}
          loadingData={loadingData}
          isDemoMode={!isSupabaseConfigured}
          onRefresh={loadData}
          onPurchase={handlePurchase}
          onUpdateProfile={handleUpdateProfile}
          onSwitchDemoRole={!isSupabaseConfigured ? handleSwitchDemoRole : undefined}
          onLogout={handleLogout}
        />
      </>
    );
  }

  const isOwner = user.role === "owner";
  const initials = user.fullName
    .split(" ")
    .slice(0, 2)
    .map((s) => s[0])
    .join("")
    .toUpperCase();

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#0b1120] text-slate-100">
      {/* Toast */}
      {toast && (
        <div className="no-print fixed bottom-4 right-4 z-50 bg-[#131c31] border border-[#24324d] rounded-lg px-4 py-2.5 shadow-xl flex items-center gap-2.5 text-xs">
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              toast.tone === "error"
                ? "bg-red-400"
                : toast.tone === "warning"
                ? "bg-amber-400"
                : "bg-emerald-400"
            }`}
          />
          <span className="text-slate-100 font-medium">{toast.text}</span>
        </div>
      )}

      {/* Mobile Backdrop */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="no-print fixed inset-0 z-30 bg-black/60 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`no-print fixed lg:static inset-y-0 left-0 z-40 w-64 shrink-0 bg-[#0e1629] border-r border-[#24324d] flex flex-col transform transition-transform duration-200 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="p-4 border-b border-[#24324d] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-blue-500 text-white flex items-center justify-center shrink-0">
              <Box className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-sm truncate text-slate-50">
                MechaCloud
              </div>
              <div className="text-xs truncate text-slate-400">
                PT Mecha Digital Nusantara
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 rounded-md text-slate-400 hover:text-slate-100"
            aria-label="Tutup Menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="p-3 space-y-1 flex-1">
          <button
            type="button"
            onClick={() => {
              setTab("dashboard");
              setMobileMenuOpen(false);
            }}
            className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm transition-colors text-left cursor-pointer ${
              tab === "dashboard"
                ? "bg-blue-500/15 text-blue-400 font-semibold"
                : "text-slate-400 hover:text-slate-100 hover:bg-[#131c31]"
            }`}
          >
            <LayoutDashboard className="w-4 h-4 shrink-0" />
            <span>Dashboard Analitik</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTab("products");
              setMobileMenuOpen(false);
            }}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm transition-colors text-left cursor-pointer ${
              tab === "products"
                ? "bg-blue-500/15 text-blue-400 font-semibold"
                : "text-slate-400 hover:text-slate-100 hover:bg-[#131c31]"
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Box className="w-4 h-4 shrink-0" />
              <span>Produk &amp; Stok</span>
            </span>
            <span className="bg-amber-500/15 text-amber-400 border border-amber-500/30 text-xs px-1.5 py-0.5 rounded-full font-mono tabular-nums">
              {metrics.lowStockProducts.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTab("orders");
              setMobileMenuOpen(false);
            }}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm transition-colors text-left cursor-pointer ${
              tab === "orders"
                ? "bg-blue-500/15 text-blue-400 font-semibold"
                : "text-slate-400 hover:text-slate-100 hover:bg-[#131c31]"
            }`}
          >
            <span className="flex items-center gap-2.5">
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span>Pesanan Pelanggan</span>
            </span>
            <span className="bg-blue-500/15 text-blue-400 border border-blue-500/30 text-xs px-1.5 py-0.5 rounded-full font-mono tabular-nums">
              {orders.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTab("logs");
              setMobileMenuOpen(false);
            }}
            className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm transition-colors text-left cursor-pointer ${
              tab === "logs"
                ? "bg-blue-500/15 text-blue-400 font-semibold"
                : "text-slate-400 hover:text-slate-100 hover:bg-[#131c31]"
            }`}
          >
            <ClipboardList className="w-4 h-4 shrink-0" />
            <span>Riwayat Mutasi Stok</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTab("reports");
              setMobileMenuOpen(false);
            }}
            className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm transition-colors text-left cursor-pointer ${
              tab === "reports"
                ? "bg-blue-500/15 text-blue-400 font-semibold"
                : "text-slate-400 hover:text-slate-100 hover:bg-[#131c31]"
            }`}
          >
            <BarChart3 className="w-4 h-4 shrink-0" />
            <span>Laporan Inventori</span>
          </button>
        </nav>

        {/* Active User Footer */}
        <div className="p-3 border-t border-[#24324d] space-y-2.5">
          {!isSupabaseConfigured && (
            <button
              type="button"
              onClick={() => handleSwitchDemoRole("customer")}
              className="w-full px-3 py-2 rounded-lg text-xs font-semibold bg-blue-500/15 border border-blue-500/30 text-blue-300 hover:bg-blue-500/25 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5" />
              Buka Portal Pelanggan
            </button>
          )}
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-blue-500 text-white flex items-center justify-center text-xs font-bold shrink-0">
                {initials}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold truncate text-slate-100">
                  {user.fullName}
                </div>
                <div className="text-xs truncate text-slate-400">
                  {isOwner ? "Owner (Super Admin)" : "Staff Admin (Shift)"}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Keluar / Ganti Akun"
              className="p-1.5 rounded-md border border-[#24324d] text-slate-400 hover:text-slate-100 cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* TOP HEADER */}
        <header className="no-print sticky top-0 z-20 bg-[#0b1120]/95 backdrop-blur border-b border-[#24324d] px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-[#24324d] text-slate-200"
              aria-label="Buka Menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold tracking-tight truncate text-slate-50">
                {TAB_META[tab].title}
              </h1>
              <p className="text-xs text-slate-400 truncate">
                {TAB_META[tab].subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {!isSupabaseConfigured ? (
              <div className="flex items-center bg-[#131c31] border border-[#24324d] rounded-lg p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setUser(DEMO_USERS.owner)}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                    isOwner
                      ? "bg-blue-500 text-white font-semibold"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  Owner
                </button>
                <button
                  type="button"
                  onClick={() => setUser(DEMO_USERS.staff)}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                    !isOwner
                      ? "bg-blue-500 text-white font-semibold"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  Staff
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={loadData}
                disabled={loadingData}
                title="Sinkronkan data terbaru dari Supabase"
                className="p-1.5 rounded-lg bg-[#131c31] border border-[#24324d] text-slate-300 hover:text-white cursor-pointer"
              >
                <RefreshCw
                  className={`w-4 h-4 ${loadingData ? "animate-spin" : ""}`}
                />
              </button>
            )}

            <button
              type="button"
              onClick={handleExportProductsCSV}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#1a2540] border border-[#24324d] text-slate-200 hover:bg-[#223052] cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingProduct(null);
                setProductModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-500 hover:bg-blue-600 text-white cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Produk</span>
            </button>
          </div>
        </header>

        <main className="print-full flex-1 p-4 sm:p-6 space-y-6 max-w-7xl w-full mx-auto">
          {/* Mode Banner (Only shown if Supabase env vars not configured yet) */}
          {!isSupabaseConfigured && (
            <div className="no-print rounded-xl px-4 py-2.5 bg-blue-500/10 border border-blue-500/25 flex flex-wrap items-center justify-between gap-2 text-xs text-blue-300">
              <span>
                <strong>Mode Demo Lokal:</strong> Data disimpan di browser.
                Tambahkan <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> &amp;{" "}
                <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
                untuk mengaktifkan Supabase Cloud DB, Auth, &amp; Storage.
              </span>
              <button
                type="button"
                onClick={handleResetDemo}
                className="underline font-semibold hover:text-white cursor-pointer"
              >
                Reset Data Demo
              </button>
            </div>
          )}

          {/* Print Header */}
          <div className="hidden print:block pb-4 border-b border-gray-300 mb-4">
            <h2 className="text-xl font-bold">
              Laporan Inventori Produk &amp; Stok &mdash; PT Mecha Digital
              Nusantara
            </h2>
            <p className="text-xs">
              Sistem MechaCloud Inventory | Dicetak:{" "}
              {formatDateTime(new Date().toISOString())}
            </p>
          </div>

          {/* ==================== TAB 1: DASHBOARD ==================== */}
          {tab === "dashboard" && (
            <section className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="bg-[#131c31] border border-[#24324d] rounded-xl p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-400">
                      Total SKU Aktif
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded-md font-medium bg-blue-500/15 text-blue-400 border border-blue-500/30">
                      Katalog
                    </span>
                  </div>
                  <div className="text-2xl font-bold tabular-nums text-slate-50">
                    {metrics.activeSkus}
                  </div>
                  <div className="text-xs text-slate-400">
                    Dari {products.length} total SKU terdaftar
                  </div>
                </div>

                <div className="bg-[#131c31] border border-[#24324d] rounded-xl p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-400">
                      Total Unit Stok
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded-md font-medium bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                      Tersedia
                    </span>
                  </div>
                  <div className="text-2xl font-bold tabular-nums text-slate-50">
                    {metrics.totalStock.toLocaleString("id-ID")}
                  </div>
                  <div className="text-xs text-slate-400">
                    Siap diproses seluruh shift admin
                  </div>
                </div>

                <div className="bg-[#131c31] border border-[#24324d] rounded-xl p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-400">
                      Stok Menipis / Habis
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded-md font-medium bg-amber-500/15 text-amber-400 border border-amber-500/30">
                      Alert
                    </span>
                  </div>
                  <div className="text-2xl font-bold tabular-nums text-slate-50">
                    {metrics.lowStockProducts.length}
                  </div>
                  <div className="text-xs text-slate-400">
                    Perlu segera restock dari supplier
                  </div>
                </div>

                <div className="bg-[#131c31] border border-[#24324d] rounded-xl p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-400">
                      Estimasi Nilai Aset Stok
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded-md font-medium bg-blue-500/15 text-blue-400 border border-blue-500/30">
                      Modal
                    </span>
                  </div>
                  <div className="text-2xl font-bold tabular-nums text-slate-50">
                    {formatRp(metrics.totalCost)}
                  </div>
                  <div className="text-xs text-slate-400">
                    Potensi margin: {formatRp(metrics.totalMargin)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-7 bg-[#131c31] border border-[#24324d] rounded-xl p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-semibold text-slate-100">
                        Distribusi Stok per Game
                      </h2>
                      <p className="text-xs text-slate-400">
                        Agregasi real-time dari katalog produk aktif
                      </p>
                    </div>
                    <span className="text-xs font-mono text-slate-400">
                      {metrics.totalStock.toLocaleString("id-ID")} unit
                    </span>
                  </div>
                  <div className="space-y-3 pt-1">
                    {metrics.byGameStock.map((g) => {
                      const pct = Math.round(
                        (g.stock / metrics.maxGameStock) * 100
                      );
                      const barClass =
                        GAME_META[g.game]?.barClass || "bg-blue-500";
                      return (
                        <div key={g.game} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-slate-200">
                              {g.game}
                            </span>
                            <span className="font-mono tabular-nums text-slate-400">
                              {g.stock.toLocaleString("id-ID")} unit
                            </span>
                          </div>
                          <div className="w-full h-2.5 rounded-full bg-[#0b1120] overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${barClass}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="lg:col-span-5 bg-[#131c31] border border-[#24324d] rounded-xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-sm font-semibold text-slate-100">
                        Peringatan Stok Menipis
                      </h2>
                      <p className="text-xs text-slate-400">
                        Stok di bawah batas minimum
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setStockFilter("LOW");
                        setTab("products");
                      }}
                      className="text-xs font-medium text-blue-400 hover:underline cursor-pointer"
                    >
                      Lihat semua
                    </button>
                  </div>
                  <div className="space-y-2.5">
                    {metrics.lowStockProducts.length === 0 ? (
                      <div className="p-4 rounded-lg bg-[#0b1120] text-xs text-center text-slate-400">
                        Semua stok produk dalam kondisi aman.
                      </div>
                    ) : (
                      metrics.lowStockProducts.slice(0, 5).map((p) => (
                        <div
                          key={p.id}
                          className="p-2.5 rounded-lg bg-[#0b1120] border border-[#24324d] flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={p.imageUrl || getDefaultGameImage(p.game)}
                              alt={p.name}
                              className="w-8 h-8 rounded-md object-cover shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-semibold truncate text-slate-100">
                                {p.name}
                              </div>
                              <div className="text-xs truncate text-slate-400">
                                {p.game} &bull; Sisa{" "}
                                <span className="font-bold text-slate-100">
                                  {p.stock}
                                </span>{" "}
                                (Min {p.minStock})
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setStockModalType("IN");
                              setStockModalProduct(p);
                            }}
                            className="px-2.5 py-1 rounded-md text-xs font-medium bg-blue-500 hover:bg-blue-600 text-white shrink-0 cursor-pointer"
                          >
                            + Restock
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              <div className="bg-[#131c31] border border-[#24324d] rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-100">
                      Aktivitas Mutasi Stok Terakhir
                    </h2>
                    <p className="text-xs text-slate-400">
                      Audit trail perubahan stok oleh Owner &amp; Staff Shift
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab("logs")}
                    className="text-xs font-medium text-blue-400 hover:underline cursor-pointer"
                  >
                    Buka semua log
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[600px]">
                    <thead>
                      <tr className="border-b border-[#24324d] text-xs text-slate-400">
                        <th className="py-2 pr-3 font-medium">Waktu</th>
                        <th className="py-2 px-3 font-medium">Produk</th>
                        <th className="py-2 px-3 font-medium">Mutasi</th>
                        <th className="py-2 px-3 font-medium">Admin</th>
                        <th className="py-2 pl-3 font-medium">Catatan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1e293b] text-xs">
                      {logs.slice(0, 5).map((l) => (
                        <tr key={l.id}>
                          <td className="py-2.5 pr-3 whitespace-nowrap text-slate-400 font-mono">
                            {formatDateTime(l.createdAt)}
                          </td>
                          <td className="py-2.5 px-3">
                            <span className="font-mono text-slate-400">
                              {l.sku}
                            </span>{" "}
                            &mdash;{" "}
                            <span className="font-medium text-slate-100">
                              {l.productName}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <span
                              className={`px-2 py-0.5 rounded-md font-mono font-semibold border ${
                                l.type === "IN"
                                  ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                                  : "bg-red-500/15 text-red-400 border-red-500/30"
                              }`}
                            >
                              {l.type === "IN" ? "+" : "-"}
                              {l.quantity}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap text-slate-400">
                            {l.adminName}
                          </td>
                          <td className="py-2.5 pl-3 text-slate-400">
                            {l.note}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {/* ==================== TAB 2: PRODUCTS CRUD ==================== */}
          {tab === "products" && (
            <section className="space-y-4">
              <div className="bg-[#131c31] border border-[#24324d] rounded-xl p-4 space-y-3">
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1 min-w-0">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Cari SKU, nama produk, atau game (misal: MLBB, 86 Diamonds)..."
                      className="w-full rounded-lg bg-[#0b1120] border border-[#24324d] pl-9 pr-3 py-2 text-xs sm:text-sm text-slate-100 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div className="grid grid-cols-2 sm:flex gap-2">
                    <select
                      value={gameFilter}
                      onChange={(e) => setGameFilter(e.target.value)}
                      className="rounded-lg bg-[#0b1120] border border-[#24324d] px-3 py-2 text-xs sm:text-sm text-slate-100 focus:outline-none focus:border-blue-500"
                    >
                      <option value="ALL">Semua Game</option>
                      {gameList.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                    <select
                      value={stockFilter}
                      onChange={(e) => setStockFilter(e.target.value)}
                      className="rounded-lg bg-[#0b1120] border border-[#24324d] px-3 py-2 text-xs sm:text-sm text-slate-100 focus:outline-none focus:border-blue-500"
                    >
                      <option value="ALL">Semua Status Stok</option>
                      <option value="SAFE">Stok Aman</option>
                      <option value="LOW">Stok Menipis / Habis</option>
                      <option value="OUT">Stok Habis (0)</option>
                    </select>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                  <span>
                    Menampilkan {filteredProducts.length} dari {products.length}{" "}
                    produk
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-md font-medium border ${
                      isOwner
                        ? "bg-blue-500/15 text-blue-400 border-blue-500/30"
                        : "bg-amber-500/15 text-amber-400 border-amber-500/30"
                    }`}
                  >
                    {isOwner
                      ? "Role Owner: Akses penuh (termasuk Hapus Produk)"
                      : "Role Staff: Hapus permanen dikunci (RBAC aktif)"}
                  </span>
                </div>
              </div>

              <div className="bg-[#131c31] border border-[#24324d] rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[820px]">
                    <thead>
                      <tr className="border-b border-[#24324d] bg-[#0e1629] text-xs text-slate-400">
                        <th className="py-3 px-4 font-medium">
                          Produk &amp; SKU
                        </th>
                        <th className="py-3 px-3 font-medium">Game</th>
                        <th className="py-3 px-3 font-medium text-right">
                          Harga Modal
                        </th>
                        <th className="py-3 px-3 font-medium text-right">
                          Harga Jual
                        </th>
                        <th className="py-3 px-3 font-medium text-center">
                          Stok
                        </th>
                        <th className="py-3 px-3 font-medium text-center">
                          Status
                        </th>
                        <th className="py-3 px-4 font-medium text-right no-print">
                          Aksi
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1e293b] text-sm">
                      {filteredProducts.length === 0 ? (
                        <tr>
                          <td
                            colSpan={7}
                            className="py-8 text-center text-xs text-slate-400"
                          >
                            Tidak ada produk yang cocok dengan filter.
                          </td>
                        </tr>
                      ) : (
                        filteredProducts.map((p) => {
                          const st = getStockStatus(p);
                          const margin = p.sellPrice - p.costPrice;
                          const marginPct =
                            p.costPrice > 0
                              ? Math.round((margin / p.costPrice) * 100)
                              : 0;
                          return (
                            <tr
                              key={p.id}
                              className="hover:bg-[#1a2540]/60 transition-colors"
                            >
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-3">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={
                                      p.imageUrl || getDefaultGameImage(p.game)
                                    }
                                    alt={p.name}
                                    className="w-10 h-10 rounded-lg object-cover border border-[#24324d] shrink-0"
                                  />
                                  <div className="min-w-0">
                                    <div className="font-semibold text-sm text-slate-100">
                                      {p.name}
                                    </div>
                                    <div className="text-xs font-mono text-slate-400">
                                      {p.sku}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3 px-3 text-xs font-medium text-slate-200 whitespace-nowrap">
                                {p.game}
                              </td>
                              <td className="py-3 px-3 text-right text-xs tabular-nums text-slate-400 whitespace-nowrap">
                                {formatRp(p.costPrice)}
                              </td>
                              <td className="py-3 px-3 text-right whitespace-nowrap">
                                <div className="text-xs font-semibold tabular-nums text-slate-100">
                                  {formatRp(p.sellPrice)}
                                </div>
                                <div className="text-xs tabular-nums text-emerald-400">
                                  +{formatRp(margin)} ({marginPct}%)
                                </div>
                              </td>
                              <td className="py-3 px-3 text-center whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
                                  <span className="font-bold tabular-nums text-sm text-slate-100">
                                    {p.stock}
                                  </span>
                                  <span
                                    className={`${st.cls} text-xs px-2 py-0.5 rounded-full font-medium`}
                                  >
                                    {st.label}
                                  </span>
                                </div>
                              </td>
                              <td className="py-3 px-3 text-center whitespace-nowrap">
                                <span
                                  className={`text-xs px-2 py-0.5 rounded-md font-medium border ${
                                    p.status === "active"
                                      ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                                      : "bg-red-500/15 text-red-400 border-red-500/30"
                                  }`}
                                >
                                  {p.status === "active" ? "Aktif" : "Nonaktif"}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-right whitespace-nowrap no-print">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setStockModalType("IN");
                                      setStockModalProduct(p);
                                    }}
                                    className="px-2.5 py-1 rounded-md text-xs font-medium bg-[#1a2540] border border-[#24324d] text-slate-200 hover:bg-[#223052] cursor-pointer"
                                  >
                                    +/- Stok
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingProduct(p);
                                      setProductModalOpen(true);
                                    }}
                                    className="px-2.5 py-1 rounded-md text-xs font-medium bg-[#1a2540] border border-[#24324d] text-slate-200 hover:bg-[#223052] cursor-pointer"
                                  >
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    disabled={!isOwner}
                                    onClick={() => setDeleteTarget(p)}
                                    title={
                                      isOwner
                                        ? "Hapus produk"
                                        : "Hanya Owner yang dapat menghapus produk"
                                    }
                                    className={`px-2.5 py-1 rounded-md text-xs font-medium border ${
                                      isOwner
                                        ? "bg-red-500/15 text-red-400 border-red-500/30 hover:bg-red-500/25 cursor-pointer"
                                        : "border-[#24324d] text-slate-500 opacity-45 cursor-not-allowed"
                                    }`}
                                  >
                                    Hapus
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {/* ==================== TAB 3: STOCK LOGS ==================== */}
          {tab === "logs" && (
            <section className="space-y-4">
              <div className="bg-[#131c31] border border-[#24324d] rounded-xl p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={logSearch}
                    onChange={(e) => setLogSearch(e.target.value)}
                    placeholder="Cari produk, admin, atau catatan mutasi..."
                    className="w-full rounded-lg bg-[#0b1120] border border-[#24324d] pl-9 pr-3 py-2 text-xs sm:text-sm text-slate-100 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={logTypeFilter}
                    onChange={(e) => setLogTypeFilter(e.target.value)}
                    className="rounded-lg bg-[#0b1120] border border-[#24324d] px-3 py-2 text-xs sm:text-sm text-slate-100 focus:outline-none focus:border-blue-500"
                  >
                    <option value="ALL">Semua Mutasi</option>
                    <option value="IN">Restock (IN)</option>
                    <option value="OUT">Keluar / Koreksi (OUT)</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleExportLogsCSV}
                    className="px-3 py-2 rounded-lg text-xs font-medium bg-[#1a2540] border border-[#24324d] text-slate-200 hover:bg-[#223052] whitespace-nowrap cursor-pointer"
                  >
                    Export Log CSV
                  </button>
                </div>
              </div>

              <div className="bg-[#131c31] border border-[#24324d] rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[740px]">
                    <thead>
                      <tr className="border-b border-[#24324d] bg-[#0e1629] text-xs text-slate-400">
                        <th className="py-3 px-4 font-medium">Waktu</th>
                        <th className="py-3 px-3 font-medium">Admin</th>
                        <th className="py-3 px-3 font-medium">
                          SKU &amp; Produk
                        </th>
                        <th className="py-3 px-3 font-medium text-center">
                          Tipe
                        </th>
                        <th className="py-3 px-3 font-medium text-right">
                          Jumlah
                        </th>
                        <th className="py-3 px-3 font-medium text-center">
                          Perubahan Stok
                        </th>
                        <th className="py-3 px-4 font-medium">Catatan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1e293b] text-xs sm:text-sm">
                      {filteredLogs.length === 0 ? (
                        <tr>
                          <td
                            colSpan={7}
                            className="py-8 text-center text-xs text-slate-400"
                          >
                            Belum ada riwayat mutasi yang cocok.
                          </td>
                        </tr>
                      ) : (
                        filteredLogs.map((l) => (
                          <tr
                            key={l.id}
                            className="hover:bg-[#1a2540]/60 transition-colors"
                          >
                            <td className="py-3 px-4 whitespace-nowrap text-xs font-mono text-slate-400">
                              {formatDateTime(l.createdAt)}
                            </td>
                            <td className="py-3 px-3 whitespace-nowrap text-xs font-medium text-slate-100">
                              {l.adminName}
                            </td>
                            <td className="py-3 px-3">
                              <span className="font-mono text-xs text-slate-400">
                                {l.sku}
                              </span>{" "}
                              &mdash;{" "}
                              <span className="font-medium text-xs text-slate-100">
                                {l.productName}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-center whitespace-nowrap">
                              <span
                                className={`text-xs px-2 py-0.5 rounded-md font-mono font-semibold border ${
                                  l.type === "IN"
                                    ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                                    : "bg-red-500/15 text-red-400 border-red-500/30"
                                }`}
                              >
                                {l.type}
                              </span>
                            </td>
                            <td
                              className={`py-3 px-3 text-right font-mono font-bold tabular-nums text-xs ${
                                l.type === "IN"
                                  ? "text-emerald-400"
                                  : "text-red-400"
                              }`}
                            >
                              {l.type === "IN" ? "+" : "-"}
                              {l.quantity}
                            </td>
                            <td className="py-3 px-3 text-center font-mono text-xs tabular-nums text-slate-400">
                              {l.prevStock} &rarr;{" "}
                              <span className="text-slate-100 font-semibold">
                                {l.nextStock}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-400">
                              {l.note}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {/* ==================== TAB 4: LAPORAN INVENTORI ==================== */}
          {tab === "reports" && (
            <section className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="bg-[#131c31] border border-[#24324d] rounded-xl p-4 space-y-1.5">
                  <div className="text-xs font-medium text-slate-400">
                    Total Nilai Modal Stok
                  </div>
                  <div className="text-xl font-bold tabular-nums text-slate-50">
                    {formatRp(metrics.totalCost)}
                  </div>
                  <div className="text-xs text-slate-400">
                    Akumulasi harga modal stok aktif
                  </div>
                </div>

                <div className="bg-[#131c31] border border-[#24324d] rounded-xl p-4 space-y-1.5">
                  <div className="text-xs font-medium text-slate-400">
                    Estimasi Nilai Jual
                  </div>
                  <div className="text-xl font-bold tabular-nums text-slate-50">
                    {formatRp(metrics.totalSell)}
                  </div>
                  <div className="text-xs text-slate-400">
                    Potensi omzet jika seluruh stok terjual
                  </div>
                </div>

                <div className="bg-[#131c31] border border-[#24324d] rounded-xl p-4 space-y-1.5">
                  <div className="text-xs font-medium text-slate-400">
                    Potensi Margin Kotor
                  </div>
                  <div className="text-xl font-bold tabular-nums text-emerald-400">
                    {formatRp(metrics.totalMargin)}
                  </div>
                  <div className="text-xs text-slate-400">
                    Rata-rata margin: {metrics.avgMarginPct}%
                  </div>
                </div>

                <div className="bg-[#131c31] border border-[#24324d] rounded-xl p-4 space-y-1.5">
                  <div className="text-xs font-medium text-slate-400">
                    Aktivitas Mutasi Stok
                  </div>
                  <div className="text-xl font-bold tabular-nums text-slate-50">
                    {logs.length.toLocaleString("id-ID")}
                  </div>
                  <div className="text-xs text-slate-400">
                    {metrics.inCount} IN &bull; {metrics.outCount} OUT tercatat
                  </div>
                </div>
              </div>

              <div className="no-print bg-[#131c31] border border-[#24324d] rounded-xl p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-slate-100">
                    Unduh &amp; Cetak Laporan Resmi
                  </h2>
                  <p className="text-xs text-slate-400">
                    Rekap inventori PT Mecha Digital Nusantara dalam format CSV
                    (Excel) atau PDF siap cetak.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleExportProductsCSV}
                    className="inline-flex items-center gap-1.5 rounded-lg py-2 px-3.5 text-xs font-semibold bg-blue-500 hover:bg-blue-600 text-white cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Export Produk (CSV)</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportLogsCSV}
                    className="inline-flex items-center gap-1.5 rounded-lg py-2 px-3.5 text-xs font-medium bg-[#1a2540] border border-[#24324d] text-slate-200 hover:bg-[#223052] cursor-pointer"
                  >
                    <FileText className="w-4 h-4" />
                    <span>Export Mutasi (CSV)</span>
                  </button>
                  <button
                    type="button"
                    onClick={handlePrintPDF}
                    className="inline-flex items-center gap-1.5 rounded-lg py-2 px-3.5 text-xs font-medium bg-[#1a2540] border border-[#24324d] text-slate-200 hover:bg-[#223052] cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Cetak / Save PDF</span>
                  </button>
                </div>
              </div>

              <div className="bg-[#131c31] border border-[#24324d] rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-[#24324d] flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-100">
                      Rekap Valuasi Stok &amp; Margin per Game
                    </h2>
                    <p className="text-xs text-slate-400">
                      Ringkasan performa katalog berdasarkan kategori game
                    </p>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[760px]">
                    <thead>
                      <tr className="border-b border-[#24324d] bg-[#0e1629] text-xs text-slate-400">
                        <th className="py-3 px-4 font-medium">
                          Game / Kategori
                        </th>
                        <th className="py-3 px-3 font-medium text-center">
                          Jumlah SKU
                        </th>
                        <th className="py-3 px-3 font-medium text-right">
                          Total Unit Stok
                        </th>
                        <th className="py-3 px-3 font-medium text-right">
                          Total Modal
                        </th>
                        <th className="py-3 px-3 font-medium text-right">
                          Estimasi Nilai Jual
                        </th>
                        <th className="py-3 px-3 font-medium text-right">
                          Potensi Margin
                        </th>
                        <th className="py-3 px-4 font-medium text-right">
                          Margin (%)
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1e293b] text-xs sm:text-sm">
                      {metrics.byGameCost.map((r) => {
                        const margin = r.sell - r.cost;
                        const pct =
                          r.cost > 0
                            ? ((margin / r.cost) * 100).toFixed(1)
                            : "0.0";
                        return (
                          <tr
                            key={r.game}
                            className="hover:bg-[#1a2540]/60 transition-colors"
                          >
                            <td className="py-3 px-4 font-semibold text-slate-100">
                              {r.game}
                            </td>
                            <td className="py-3 px-3 text-center tabular-nums text-slate-400">
                              {r.skus} SKU
                            </td>
                            <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-100">
                              {r.stock.toLocaleString("id-ID")}
                            </td>
                            <td className="py-3 px-3 text-right tabular-nums text-slate-400">
                              {formatRp(r.cost)}
                            </td>
                            <td className="py-3 px-3 text-right tabular-nums text-slate-100">
                              {formatRp(r.sell)}
                            </td>
                            <td className="py-3 px-3 text-right tabular-nums font-semibold text-emerald-400">
                              +{formatRp(margin)}
                            </td>
                            <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-100">
                              {pct}%
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot className="border-t-2 border-[#24324d] bg-[#0e1629] text-xs sm:text-sm font-bold">
                      <tr>
                        <td className="py-3 px-4 text-slate-100">
                          Total Keseluruhan
                        </td>
                        <td className="py-3 px-3 text-center tabular-nums text-slate-100">
                          {products.length} SKU
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-100">
                          {metrics.totalStock.toLocaleString("id-ID")}
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums text-slate-100">
                          {formatRp(metrics.totalCost)}
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums text-slate-100">
                          {formatRp(metrics.totalSell)}
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums text-emerald-400">
                          +{formatRp(metrics.totalMargin)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-100">
                          {metrics.avgMarginPct}%
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            </section>
          )}

          {/* TAB: PESANAN PELANGGAN */}
          {tab === "orders" && (
            <section className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-[#131c31] border border-[#24324d] rounded-xl p-4">
                  <div className="text-xs text-slate-400">Total Pesanan</div>
                  <div className="text-2xl font-bold text-slate-50 mt-1 tabular-nums">
                    {orders.length}
                  </div>
                </div>
                <div className="bg-[#131c31] border border-[#24324d] rounded-xl p-4">
                  <div className="text-xs text-slate-400">Unit Terjual ke Pelanggan</div>
                  <div className="text-2xl font-bold text-slate-50 mt-1 tabular-nums">
                    {orders.reduce((s, o) => s + o.quantity, 0)} unit
                  </div>
                </div>
                <div className="bg-[#131c31] border border-[#24324d] rounded-xl p-4">
                  <div className="text-xs text-slate-400">Total Pendapatan Pelanggan</div>
                  <div className="text-2xl font-bold text-emerald-400 mt-1 tabular-nums">
                    {formatRp(orders.reduce((s, o) => s + o.totalPrice, 0))}
                  </div>
                </div>
              </div>

              <div className="bg-[#131c31] border border-[#24324d] rounded-xl overflow-hidden">
                <div className="p-4 border-b border-[#24324d] flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-bold text-slate-50">
                      Transaksi Pembelian Pelanggan
                    </h2>
                    <p className="text-xs text-slate-400">
                      Setiap pembelian pelanggan otomatis mengurangi stok dan tercatat sebagai mutasi OUT
                    </p>
                  </div>
                </div>
                {orders.length === 0 ? (
                  <div className="p-10 text-center text-sm text-slate-400">
                    Belum ada pesanan pelanggan.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[#24324d] bg-[#0e1629] text-xs uppercase tracking-wider text-slate-400">
                          <th className="py-3 px-4 font-medium">Order</th>
                          <th className="py-3 px-3 font-medium">Pelanggan</th>
                          <th className="py-3 px-3 font-medium">Produk</th>
                          <th className="py-3 px-3 font-medium">ID Game</th>
                          <th className="py-3 px-3 font-medium text-right">Qty</th>
                          <th className="py-3 px-3 font-medium text-right">Total</th>
                          <th className="py-3 px-3 font-medium">Pembayaran</th>
                          <th className="py-3 px-4 font-medium">Waktu</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1e293b] text-xs sm:text-sm">
                        {orders.map((ord) => (
                          <tr key={ord.id} className="hover:bg-[#1a2540]/60 transition-colors">
                            <td className="py-3 px-4 font-mono text-xs text-blue-400 font-semibold">
                              {ord.orderCode}
                            </td>
                            <td className="py-3 px-3">
                              <div className="font-semibold text-slate-100">{ord.customerName}</div>
                              <div className="text-xs text-slate-400">
                                {ord.customerEmail}
                                {ord.customerPhone ? ` • ${ord.customerPhone}` : ""}
                              </div>
                            </td>
                            <td className="py-3 px-3">
                              <div className="font-medium text-slate-100">{ord.productName}</div>
                              <div className="text-xs text-slate-400">{ord.game} &bull; {ord.sku}</div>
                            </td>
                            <td className="py-3 px-3 font-mono text-xs text-slate-200">
                              {ord.gameAccountId}
                            </td>
                            <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-100">
                              {ord.quantity}
                            </td>
                            <td className="py-3 px-3 text-right font-semibold tabular-nums text-emerald-400">
                              {formatRp(ord.totalPrice)}
                            </td>
                            <td className="py-3 px-3 text-xs text-slate-300">
                              {ord.paymentMethod}
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-400 whitespace-nowrap">
                              {formatDateTime(ord.createdAt)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          )}
        </main>
      </div>

      {/* MODALS */}
      {productModalOpen && (
        <ProductModal
          key={editingProduct?.id ?? "new-product"}
          editingProduct={editingProduct}
          onClose={() => setProductModalOpen(false)}
          onSubmit={handleSaveProduct}
        />
      )}

      {stockModalProduct && (
        <StockModal
          key={`${stockModalProduct.id}-${stockModalType}`}
          product={stockModalProduct}
          initialType={stockModalType}
          onClose={() => setStockModalProduct(null)}
          onConfirm={handleStockMutate}
        />
      )}

      {deleteTarget && (
        <div className="no-print fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#131c31] border border-[#24324d] rounded-xl w-full max-w-sm shadow-2xl p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-red-500/15 text-red-400 shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-slate-50">
                  Hapus Produk?
                </h3>
                <p className="text-xs text-slate-400">
                  Yakin ingin menghapus{" "}
                  <strong className="text-slate-100">
                    {deleteTarget.name}
                  </strong>{" "}
                  ({deleteTarget.sku}) secara permanen dari database PT Mecha
                  Digital Nusantara?
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-lg text-xs font-medium bg-[#1a2540] border border-[#24324d] text-slate-200 hover:bg-[#223052] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-red-500/15 text-red-400 border border-red-500/30 hover:bg-red-500/25 cursor-pointer"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
