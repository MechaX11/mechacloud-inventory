"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowLeftRight,
  Box,
  CheckCircle2,
  ClipboardList,
  Gamepad2,
  LogOut,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Save,
  Search,
  ShoppingBag,
  ShoppingCart,
  User,
} from "lucide-react";
import {
  CustomerOrder,
  CustomerTabKey,
  Product,
  ProfileUpdatePayload,
  PurchasePayload,
  Role,
  UserProfile,
} from "@/types/inventory";
import {
  formatDateTime,
  formatRp,
  GAME_OPTIONS,
  getGameCoverImage,
  getNominalItemIcon,
} from "@/lib/seedData";
import CheckoutModal from "@/components/CheckoutModal";

interface CustomerPortalProps {
  user: UserProfile;
  products: Product[];
  orders: CustomerOrder[];
  loadingData: boolean;
  isDemoMode: boolean;
  onRefresh: () => void;
  onPurchase: (payload: PurchasePayload) => Promise<void>;
  onUpdateProfile: (payload: ProfileUpdatePayload) => Promise<void>;
  onSwitchDemoRole?: (role: Role) => void;
  onLogout: () => void;
}

export default function CustomerPortal({
  user,
  products,
  orders,
  loadingData,
  isDemoMode,
  onRefresh,
  onPurchase,
  onUpdateProfile,
  onSwitchDemoRole,
  onLogout,
}: CustomerPortalProps) {
  const [tab, setTab] = useState<CustomerTabKey>("shop");
  const [search, setSearch] = useState("");
  const [gameFilter, setGameFilter] = useState("ALL");
  const [checkoutProduct, setCheckoutProduct] = useState<Product | null>(null);

  // Profile form state
  const [fullName, setFullName] = useState(user.fullName);
  const [phone, setPhone] = useState(user.phone || "");
  const [address, setAddress] = useState(user.address || "");
  const [favoriteGame, setFavoriteGame] = useState(user.favoriteGame || "");
  const [favoriteGameId, setFavoriteGameId] = useState(
    user.favoriteGameId || ""
  );
  const [savingProfile, setSavingProfile] = useState(false);

  const activeProducts = useMemo(
    () => products.filter((p) => p.status === "active"),
    [products]
  );

  const gameList = useMemo(
    () => [...new Set(activeProducts.map((p) => p.game))].sort(),
    [activeProducts]
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeProducts.filter((p) => {
      const matchQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.game.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q);
      const matchG = gameFilter === "ALL" || p.game === gameFilter;
      return matchQ && matchG;
    });
  }, [activeProducts, search, gameFilter]);

  const customerStats = useMemo(() => {
    const totalOrders = orders.length;
    const totalSpent = orders.reduce((sum, o) => sum + o.totalPrice, 0);
    const totalItems = orders.reduce((sum, o) => sum + o.quantity, 0);
    return { totalOrders, totalSpent, totalItems };
  }, [orders]);

  const initials = user.fullName
    .split(" ")
    .slice(0, 2)
    .map((s) => s[0])
    .join("")
    .toUpperCase();

  async function handleProfileSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await onUpdateProfile({
        fullName,
        phone,
        address,
        favoriteGame,
        favoriteGameId,
      });
    } finally {
      setSavingProfile(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0b1120] text-slate-100 flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-[#0e1629] border-b border-[#24324d]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-blue-500 text-white flex items-center justify-center shrink-0">
              <Box className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-sm text-slate-50 truncate">
                MechaCloud Store
              </div>
              <div className="text-[11px] text-slate-400 truncate">
                Portal Pelanggan &bull; Top-Up Game Instan
              </div>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-1 bg-[#0b1120] p-1 rounded-lg border border-[#24324d]">
            <button
              type="button"
              onClick={() => setTab("shop")}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                tab === "shop"
                  ? "bg-blue-500 text-white"
                  : "text-slate-400 hover:text-slate-100"
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              Katalog Top-Up
            </button>
            <button
              type="button"
              onClick={() => setTab("orders")}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                tab === "orders"
                  ? "bg-blue-500 text-white"
                  : "text-slate-400 hover:text-slate-100"
              }`}
            >
              <ClipboardList className="w-3.5 h-3.5" />
              Pesanan Saya ({orders.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("profile")}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                tab === "profile"
                  ? "bg-blue-500 text-white"
                  : "text-slate-400 hover:text-slate-100"
              }`}
            >
              <User className="w-3.5 h-3.5" />
              Profil Pelanggan
            </button>
          </nav>

          <div className="flex items-center gap-2">
            {isDemoMode && onSwitchDemoRole && (
              <button
                type="button"
                onClick={() => onSwitchDemoRole("owner")}
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-500/15 border border-amber-500/30 text-amber-300 hover:bg-amber-500/25 flex items-center gap-1.5 cursor-pointer"
                title="Beralih ke Portal Admin untuk cek stok & log mutasi"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Cek Stok Admin</span>
              </button>
            )}
            <button
              type="button"
              onClick={onRefresh}
              disabled={loadingData}
              className="p-2 rounded-lg bg-[#131c31] border border-[#24324d] text-slate-300 hover:text-white cursor-pointer"
              title="Refresh Data"
            >
              <RefreshCw
                className={`w-4 h-4 ${loadingData ? "animate-spin" : ""}`}
              />
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#131c31] border border-[#24324d] text-slate-300 hover:text-red-300 hover:border-red-500/30 flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>

        {/* Mobile Tab Bar */}
        <div className="md:hidden px-4 pb-2.5 flex items-center gap-1.5 overflow-x-auto">
          <button
            type="button"
            onClick={() => setTab("shop")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 ${
              tab === "shop"
                ? "bg-blue-500 text-white"
                : "bg-[#131c31] text-slate-400 border border-[#24324d]"
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            Katalog
          </button>
          <button
            type="button"
            onClick={() => setTab("orders")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 ${
              tab === "orders"
                ? "bg-blue-500 text-white"
                : "bg-[#131c31] text-slate-400 border border-[#24324d]"
            }`}
          >
            <ClipboardList className="w-3.5 h-3.5" />
            Pesanan ({orders.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("profile")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 ${
              tab === "profile"
                ? "bg-blue-500 text-white"
                : "bg-[#131c31] text-slate-400 border border-[#24324d]"
            }`}
          >
            <User className="w-3.5 h-3.5" />
            Profil
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {tab === "shop" && (
          <>
            {/* Welcome & Quick Filters */}
            <div className="bg-[#131c31] border border-[#24324d] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-lg font-bold text-slate-50">
                  Halo, {user.fullName}
                </h1>
                <p className="text-xs text-slate-400 mt-0.5">
                  Pilih nominal top-up game favorit Anda. Pembelian langsung terhubung dengan stok gudang PT Mecha Digital Nusantara.
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <div className="px-3 py-2 rounded-lg bg-[#0b1120] border border-[#24324d]">
                  <span className="text-slate-400">Produk Tersedia: </span>
                  <span className="font-bold text-slate-100">
                    {activeProducts.filter((p) => p.stock > 0).length} SKU
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setTab("profile")}
                  className="px-3 py-2 rounded-lg bg-[#0b1120] border border-[#24324d] hover:border-blue-500/40 text-blue-400 font-semibold cursor-pointer"
                >
                  Edit Profil
                </button>
              </div>
            </div>

            {/* Game Unggulan Showcase (Codashop-style Game Cards) */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-200">
                  Game Unggulan
                </h2>
                {gameFilter !== "ALL" && (
                  <button
                    type="button"
                    onClick={() => setGameFilter("ALL")}
                    className="text-xs font-semibold text-blue-400 hover:text-blue-300 cursor-pointer"
                  >
                    Tampilkan Semua Game
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {gameList.map((g) => {
                  const selected = gameFilter === g;
                  const count = activeProducts.filter(
                    (p) => p.game === g && p.stock > 0
                  ).length;
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() =>
                        setGameFilter(selected ? "ALL" : g)
                      }
                      className={`group text-left rounded-xl overflow-hidden bg-[#131c31] border transition-all cursor-pointer ${
                        selected
                          ? "border-blue-500 ring-2 ring-blue-500/40"
                          : "border-[#24324d] hover:border-blue-400/50"
                      }`}
                    >
                      <div
                        className={`aspect-square w-full overflow-hidden ${
                          g === "Valorant" ? "bg-white p-3" : "bg-[#0b1120]"
                        }`}
                      >
                        <img
                          src={getGameCoverImage(g)}
                          alt={g}
                          className={`w-full h-full group-hover:scale-105 transition-transform duration-200 ${
                            g === "Valorant" ? "object-contain" : "object-cover"
                          }`}
                        />
                      </div>
                      <div className="p-2.5 text-center">
                        <div className="text-xs font-bold text-slate-100 truncate">
                          {g}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {count} nominal aktif
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Search & Game Filter */}
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari game, nominal diamond, UC, atau SKU..."
                  className="w-full rounded-lg bg-[#131c31] border border-[#24324d] pl-9 pr-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
                />
              </div>
              <select
                value={gameFilter}
                onChange={(e) => setGameFilter(e.target.value)}
                className="rounded-lg bg-[#131c31] border border-[#24324d] px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
              >
                <option value="ALL">Semua Game</option>
                {gameList.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            {/* Nominal Top-Up Grid (Codashop-style Nominal Cards) */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-200">
                  {gameFilter === "ALL"
                    ? "Pilih Nominal Top-Up"
                    : `Nominal Top-Up — ${gameFilter}`}
                </h2>
                <span className="text-xs text-slate-400">
                  {filteredProducts.length} produk ditampilkan
                </span>
              </div>

              {filteredProducts.length === 0 ? (
                <div className="bg-[#131c31] border border-[#24324d] rounded-xl p-10 text-center text-sm text-slate-400">
                  Tidak ada produk yang cocok dengan pencarian Anda.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5">
                  {filteredProducts.map((p) => {
                    const isOut = p.stock <= 0;
                    const isLow = p.stock > 0 && p.stock < p.minStock;
                    const itemImg =
                      p.imageUrl || getNominalItemIcon(p.game, p.name);
                    return (
                      <div
                        key={p.id}
                        className={`bg-[#131c31] border rounded-xl p-3.5 flex flex-col justify-between gap-3 transition-colors ${
                          isOut
                            ? "border-[#24324d] opacity-65"
                            : "border-[#24324d] hover:border-blue-500/60"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-[10px] font-semibold text-blue-400 truncate">
                            {p.game}
                          </span>
                          <span
                            className={`text-[10px] px-1.5 py-0.5 rounded font-semibold shrink-0 ${
                              isOut
                                ? "bg-red-500/15 text-red-400 border border-red-500/30"
                                : isLow
                                ? "bg-amber-500/15 text-amber-400 border border-amber-500/30"
                                : "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                            }`}
                          >
                            {isOut ? "Habis" : `Stok ${p.stock}`}
                          </span>
                        </div>

                        <div className="text-center space-y-2 py-1">
                          <h3 className="text-xs sm:text-sm font-bold text-slate-50 leading-snug line-clamp-2 min-h-[2.25rem] flex items-center justify-center">
                            {p.name}
                          </h3>
                          <div className="w-14 h-14 mx-auto rounded-xl bg-[#0b1120] border border-[#24324d] flex items-center justify-center p-1.5">
                            <img
                              src={itemImg}
                              alt={p.name}
                              className="w-full h-full object-contain"
                            />
                          </div>
                          <div className="text-[11px] font-mono text-slate-400">
                            {p.sku}
                          </div>
                        </div>

                        <div className="pt-2.5 border-t border-[#24324d] space-y-2 text-center">
                          <div className="text-sm sm:text-base font-extrabold text-emerald-400">
                            {formatRp(p.sellPrice)}
                          </div>
                          <button
                            type="button"
                            disabled={isOut}
                            onClick={() => setCheckoutProduct(p)}
                            className={`w-full py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                              isOut
                                ? "bg-[#1a2540] text-slate-500 cursor-not-allowed"
                                : "bg-blue-500 hover:bg-blue-600 text-white cursor-pointer"
                            }`}
                          >
                            <ShoppingCart className="w-3.5 h-3.5" />
                            {isOut ? "Stok Habis" : "Beli Sekarang"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}

        {tab === "orders" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-[#131c31] border border-[#24324d] rounded-xl p-4">
                <div className="text-xs text-slate-400">Total Transaksi</div>
                <div className="text-2xl font-bold text-slate-50 mt-1">
                  {customerStats.totalOrders}
                </div>
              </div>
              <div className="bg-[#131c31] border border-[#24324d] rounded-xl p-4">
                <div className="text-xs text-slate-400">Total Item Dibeli</div>
                <div className="text-2xl font-bold text-slate-50 mt-1">
                  {customerStats.totalItems} unit
                </div>
              </div>
              <div className="bg-[#131c31] border border-[#24324d] rounded-xl p-4">
                <div className="text-xs text-slate-400">Total Belanja</div>
                <div className="text-2xl font-bold text-emerald-400 mt-1">
                  {formatRp(customerStats.totalSpent)}
                </div>
              </div>
            </div>

            <div className="bg-[#131c31] border border-[#24324d] rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-[#24324d] flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-50">
                    Riwayat Pembelian Anda
                  </h2>
                  <p className="text-xs text-slate-400">
                    Semua transaksi top-up tercatat otomatis dan memotong stok inventori
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTab("shop")}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-500 hover:bg-blue-600 text-white cursor-pointer"
                >
                  Belanja Lagi
                </button>
              </div>

              {orders.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-400">
                  Belum ada riwayat pembelian. Yuk mulai top-up di Katalog!
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#0e1629] text-slate-400 border-b border-[#24324d]">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Kode Order</th>
                        <th className="px-4 py-3 font-semibold">Produk</th>
                        <th className="px-4 py-3 font-semibold">ID Game</th>
                        <th className="px-4 py-3 font-semibold">Qty</th>
                        <th className="px-4 py-3 font-semibold">Total</th>
                        <th className="px-4 py-3 font-semibold">Pembayaran</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 font-semibold">Waktu</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#24324d]">
                      {orders.map((ord) => (
                        <tr key={ord.id} className="hover:bg-[#1a2540]/40">
                          <td className="px-4 py-3 font-mono font-semibold text-blue-400">
                            {ord.orderCode}
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-semibold text-slate-100">
                              {ord.productName}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {ord.game} &bull; {ord.sku}
                            </div>
                          </td>
                          <td className="px-4 py-3 font-mono text-slate-200">
                            {ord.gameAccountId}
                          </td>
                          <td className="px-4 py-3 font-semibold text-slate-100">
                            {ord.quantity}
                          </td>
                          <td className="px-4 py-3 font-semibold text-emerald-400">
                            {formatRp(ord.totalPrice)}
                          </td>
                          <td className="px-4 py-3 text-slate-300">
                            {ord.paymentMethod}
                          </td>
                          <td className="px-4 py-3">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[11px] font-medium">
                              <CheckCircle2 className="w-3 h-3" />
                              Selesai
                            </span>
                          </td>
                          <td className="px-4 py-3 text-slate-400 whitespace-nowrap">
                            {formatDateTime(ord.createdAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === "profile" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Profile Summary Card */}
            <div className="bg-[#131c31] border border-[#24324d] rounded-xl p-6 space-y-5 h-fit">
              <div className="flex items-center gap-3.5">
                <div className="w-14 h-14 rounded-xl bg-blue-500 text-white flex items-center justify-center text-lg font-bold shrink-0">
                  {initials || "PL"}
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-bold text-slate-50 truncate">
                    {user.fullName}
                  </h2>
                  <p className="text-xs text-slate-400 truncate">{user.email}</p>
                  <span className="inline-block mt-1.5 px-2 py-0.5 rounded text-[11px] font-semibold bg-blue-500/15 text-blue-400 border border-blue-500/30">
                    Pelanggan Terdaftar
                  </span>
                </div>
              </div>

              <div className="pt-4 border-t border-[#24324d] space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Total Pesanan</span>
                  <span className="font-bold text-slate-100">
                    {customerStats.totalOrders} transaksi
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Total Belanja</span>
                  <span className="font-bold text-emerald-400">
                    {formatRp(customerStats.totalSpent)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Game Favorit</span>
                  <span className="font-semibold text-slate-200">
                    {user.favoriteGame || "Belum diatur"}
                  </span>
                </div>
              </div>
            </div>

            {/* Editable Profile Form */}
            <div className="lg:col-span-2 bg-[#131c31] border border-[#24324d] rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-[#24324d]">
                <h3 className="text-base font-bold text-slate-50">
                  Pengaturan Profil Pelanggan
                </h3>
                <p className="text-xs text-slate-400">
                  Lengkapi data kontak dan ID Game default untuk mempercepat proses checkout
                </p>
              </div>

              <form onSubmit={handleProfileSubmit} className="p-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-400">
                      Nama Lengkap <span className="text-red-400">*</span>
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full rounded-lg bg-[#0b1120] border border-[#24324d] pl-9 pr-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-400">
                      Email Akun
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        disabled
                        value={user.email}
                        className="w-full rounded-lg bg-[#0b1120]/60 border border-[#24324d] pl-9 pr-3 py-2 text-sm text-slate-400 cursor-not-allowed"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-400">
                      No. WhatsApp / Telepon
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="0812xxxxxxxx"
                        className="w-full rounded-lg bg-[#0b1120] border border-[#24324d] pl-9 pr-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-400">
                      Game Favorit
                    </label>
                    <div className="relative">
                      <Gamepad2 className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <select
                        value={favoriteGame}
                        onChange={(e) => setFavoriteGame(e.target.value)}
                        className="w-full rounded-lg bg-[#0b1120] border border-[#24324d] pl-9 pr-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
                      >
                        <option value="">-- Pilih Game --</option>
                        {GAME_OPTIONS.map((g) => (
                          <option key={g} value={g}>
                            {g}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-400">
                    ID Game Default (Otomatis terisi saat checkout)
                  </label>
                  <input
                    type="text"
                    value={favoriteGameId}
                    onChange={(e) => setFavoriteGameId(e.target.value)}
                    placeholder="Contoh: 123456789 (2045)"
                    className="w-full rounded-lg bg-[#0b1120] border border-[#24324d] px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-400">
                    Alamat / Catatan Pengiriman
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                    <textarea
                      rows={3}
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Masukkan kota atau alamat lengkap"
                      className="w-full rounded-lg bg-[#0b1120] border border-[#24324d] pl-9 pr-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="px-4 py-2 rounded-lg text-xs font-semibold bg-blue-500 hover:bg-blue-600 text-white flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    {savingProfile ? "Menyimpan..." : "Simpan Profil"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>

      {checkoutProduct && (
        <CheckoutModal
          product={checkoutProduct}
          user={user}
          onClose={() => setCheckoutProduct(null)}
          onConfirm={onPurchase}
        />
      )}
    </div>
  );
}
