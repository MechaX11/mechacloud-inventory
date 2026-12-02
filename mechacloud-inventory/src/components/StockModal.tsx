"use client";

import React, { useState } from "react";
import { X } from "lucide-react";
import { Product } from "@/types/inventory";

interface StockModalProps {
  product: Product;
  initialType?: "IN" | "OUT";
  onClose: () => void;
  onConfirm: (
    product: Product,
    type: "IN" | "OUT",
    quantity: number,
    note: string
  ) => Promise<void>;
}

export default function StockModal({
  product,
  initialType = "IN",
  onClose,
  onConfirm,
}: StockModalProps) {
  const [type, setType] = useState<"IN" | "OUT">(initialType);
  const [quantity, setQuantity] = useState<number>(25);
  const [note, setNote] = useState(
    initialType === "IN"
      ? "Restock dari supplier resmi"
      : "Penjualan batch / koreksi stok"
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!product) return;
    setSaving(true);
    setError(null);
    try {
      await onConfirm(product, type, Number(quantity), note.trim());
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memperbarui stok.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#131c31] border border-[#24324d] rounded-xl w-full max-w-md shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#24324d] flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-50">
              Mutasi Stok (IN / OUT)
            </h3>
            <p className="text-xs text-slate-400">
              {product.sku} &mdash; {product.name} ({product.game})
            </p>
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

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="rounded-lg px-3 py-2 text-xs bg-red-500/10 border border-red-500/30 text-red-300">
              {error}
            </div>
          )}

          <div className="flex items-center justify-between p-3 rounded-lg bg-[#0b1120] border border-[#24324d] text-xs">
            <span className="text-slate-400">Stok saat ini</span>
            <span className="font-bold text-sm tabular-nums text-slate-100">
              {product.stock} unit
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setType("IN");
                setNote("Restock dari supplier resmi");
              }}
              className={`py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                type === "IN"
                  ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/40"
                  : "border-[#24324d] text-slate-400 hover:text-slate-200"
              }`}
            >
              + Restock (IN)
            </button>
            <button
              type="button"
              onClick={() => {
                setType("OUT");
                setNote("Penjualan batch / koreksi stok");
              }}
              className={`py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                type === "OUT"
                  ? "bg-red-500/15 text-red-400 border-red-500/40"
                  : "border-[#24324d] text-slate-400 hover:text-slate-200"
              }`}
            >
              - Keluar / Koreksi (OUT)
            </button>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium text-slate-400">
              Jumlah Unit
            </label>
            <input
              type="number"
              min={1}
              required
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
              className="w-full rounded-lg bg-[#0b1120] border border-[#24324d] px-3 py-2 text-sm tabular-nums text-slate-100 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium text-slate-400">
              Catatan Audit
            </label>
            <input
              type="text"
              required
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Contoh: Restock persiapan event game"
              className="w-full rounded-lg bg-[#0b1120] border border-[#24324d] px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="pt-3 border-t border-[#24324d] flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-medium bg-[#1a2540] border border-[#24324d] text-slate-200 hover:bg-[#223052] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-blue-500 hover:bg-blue-600 text-white disabled:opacity-50 cursor-pointer"
            >
              {saving ? "Memproses..." : "Konfirmasi Mutasi"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
