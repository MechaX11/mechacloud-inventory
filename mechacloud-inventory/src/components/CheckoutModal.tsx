"use client";

import React, { useState } from "react";
import { CheckCircle2, CreditCard, Gamepad2, ShoppingBag, X } from "lucide-react";
import { Product, PurchasePayload, UserProfile } from "@/types/inventory";
import { formatRp, getNominalItemIcon, PAYMENT_METHODS } from "@/lib/seedData";

interface CheckoutModalProps {
  product: Product;
  user: UserProfile;
  onClose: () => void;
  onConfirm: (payload: PurchasePayload) => Promise<void>;
}

export default function CheckoutModal({
  product,
  user,
  onClose,
  onConfirm,
}: CheckoutModalProps) {
  const defaultGameId =
    user.favoriteGame &&
    user.favoriteGame.toLowerCase() === product.game.toLowerCase() &&
    user.favoriteGameId
      ? user.favoriteGameId
      : "";

  const [quantity, setQuantity] = useState<number>(1);
  const [gameAccountId, setGameAccountId] = useState<string>(defaultGameId);
  const [paymentMethod, setPaymentMethod] = useState<string>(PAYMENT_METHODS[0]);
  const [customerPhone, setCustomerPhone] = useState<string>(user.phone || "");
  const [note, setNote] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const maxQty = Math.max(1, product.stock);
  const totalPrice = product.sellPrice * quantity;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (quantity < 1 || quantity > product.stock) {
      setError(`Jumlah harus antara 1 dan ${product.stock}.`);
      return;
    }
    if (!gameAccountId.trim()) {
      setError("ID Akun Game / Server wajib diisi agar top-up dapat diproses.");
      return;
    }

    setSubmitting(true);
    try {
      await onConfirm({
        product,
        quantity,
        gameAccountId: gameAccountId.trim(),
        paymentMethod,
        customerPhone: customerPhone.trim(),
        note: note.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memproses pembelian.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#131c31] border border-[#24324d] rounded-xl w-full max-w-lg shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-5 py-4 border-b border-[#24324d] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-500/15 text-blue-400 flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-50">
                Checkout Pembelian
              </h3>
              <p className="text-xs text-slate-400">
                Stok admin akan otomatis berkurang setelah pembayaran
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          {error && (
            <div className="rounded-lg px-3 py-2 text-xs bg-red-500/10 border border-red-500/30 text-red-300">
              {error}
            </div>
          )}

          {/* Product Summary */}
          <div className="flex items-center gap-3 p-3 rounded-lg bg-[#0b1120] border border-[#24324d]">
            <img
              src={product.imageUrl || getNominalItemIcon(product.game, product.name)}
              alt={product.name}
              className="w-12 h-12 rounded-lg object-contain p-1 bg-[#131c31] shrink-0 border border-[#24324d]"
            />
            <div className="min-w-0 flex-1">
              <div className="text-xs text-blue-400 font-semibold">
                {product.game} &bull; {product.sku}
              </div>
              <div className="text-sm font-bold text-slate-100 truncate">
                {product.name}
              </div>
              <div className="text-xs text-slate-400">
                Harga: <span className="text-slate-200 font-semibold">{formatRp(product.sellPrice)}</span> &bull; Stok tersedia:{" "}
                <span className="text-emerald-400 font-semibold">{product.stock}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-400">
                Jumlah Beli
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-9 h-9 rounded-lg bg-[#0b1120] border border-[#24324d] text-slate-200 hover:bg-[#1a2540] font-bold cursor-pointer"
                >
                  -
                </button>
                <input
                  type="number"
                  min={1}
                  max={maxQty}
                  required
                  value={quantity}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (!Number.isNaN(val)) {
                      setQuantity(Math.min(maxQty, Math.max(1, val)));
                    }
                  }}
                  className="w-full text-center rounded-lg bg-[#0b1120] border border-[#24324d] px-3 py-2 text-sm font-semibold text-slate-100 focus:outline-none focus:border-blue-500"
                />
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                  className="w-9 h-9 rounded-lg bg-[#0b1120] border border-[#24324d] text-slate-200 hover:bg-[#1a2540] font-bold cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-400">
                No. WhatsApp (Opsional)
              </label>
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="0812xxxxxxxx"
                className="w-full rounded-lg bg-[#0b1120] border border-[#24324d] px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-400">
              ID Akun Game / Zone / Server <span className="text-red-400">*</span>
            </label>
            <div className="relative">
              <Gamepad2 className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={gameAccountId}
                onChange={(e) => setGameAccountId(e.target.value)}
                placeholder="Contoh: 123456789 (2045) atau Player#TAG"
                className="w-full rounded-lg bg-[#0b1120] border border-[#24324d] pl-9 pr-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
              />
            </div>
            {defaultGameId && (
              <p className="text-[11px] text-emerald-400">
                Terisi otomatis dari ID Game favorit di profil Anda.
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-400">
              Metode Pembayaran
            </label>
            <div className="relative">
              <CreditCard className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full rounded-lg bg-[#0b1120] border border-[#24324d] pl-9 pr-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-400">
              Catatan Tambahan (Opsional)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Contoh: Nickname In-Game MechaPlayer"
              className="w-full rounded-lg bg-[#0b1120] border border-[#24324d] px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Total Box */}
          <div className="rounded-lg bg-[#0b1120] border border-[#24324d] p-3.5 flex items-center justify-between">
            <div>
              <div className="text-xs text-slate-400">Total Pembayaran</div>
              <div className="text-lg font-bold text-slate-50">
                {formatRp(totalPrice)}
              </div>
            </div>
            <div className="text-right text-xs text-slate-400">
              <div>{quantity} &times; {formatRp(product.sellPrice)}</div>
              <div className="text-emerald-400 font-medium">Proses Instan</div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#1a2540] border border-[#24324d] text-slate-300 hover:text-white cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting || product.stock <= 0}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-blue-500 hover:bg-blue-600 text-white flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              {submitting ? "Memproses..." : `Bayar ${formatRp(totalPrice)}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
