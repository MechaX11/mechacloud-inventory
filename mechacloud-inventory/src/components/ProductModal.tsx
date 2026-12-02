"use client";

import React, { useState } from "react";
import { Upload, X } from "lucide-react";
import { Product, ProductPayload } from "@/types/inventory";
import {
  formatRp,
  GAME_OPTIONS,
  getDefaultGameImage,
} from "@/lib/seedData";
import { uploadProductImage } from "@/lib/inventoryService";

interface ProductModalProps {
  editingProduct: Product | null;
  onClose: () => void;
  onSubmit: (payload: ProductPayload, editing: Product | null) => Promise<void>;
}

export default function ProductModal({
  editingProduct,
  onClose,
  onSubmit,
}: ProductModalProps) {
  const [game, setGame] = useState<string>(
    editingProduct?.game ?? GAME_OPTIONS[0]
  );
  const [sku, setSku] = useState(editingProduct?.sku ?? "");
  const [name, setName] = useState(editingProduct?.name ?? "");
  const [costPrice, setCostPrice] = useState<number>(
    editingProduct?.costPrice ?? 0
  );
  const [sellPrice, setSellPrice] = useState<number>(
    editingProduct?.sellPrice ?? 0
  );
  const [stock, setStock] = useState<number>(editingProduct?.stock ?? 50);
  const [minStock, setMinStock] = useState<number>(
    editingProduct?.minStock ?? 15
  );
  const [status, setStatus] = useState<"active" | "inactive">(
    editingProduct?.status ?? "active"
  );
  const [imageUrl, setImageUrl] = useState<string | null>(
    editingProduct?.imageUrl ?? null
  );
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const margin = sellPrice - costPrice;
  const marginPct = costPrice > 0 ? Math.round((margin / costPrice) * 100) : 0;
  const previewSrc = imageUrl || getDefaultGameImage(game);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const publicUrl = await uploadProductImage(file);
      setImageUrl(publicUrl);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal mengunggah gambar ke Cloud Storage."
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onSubmit(
        {
          game,
          sku: sku.trim().toUpperCase(),
          name: name.trim(),
          costPrice: Number(costPrice),
          sellPrice: Number(sellPrice),
          stock: Number(stock),
          minStock: Number(minStock),
          status,
          imageUrl,
        },
        editingProduct
      );
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menyimpan produk."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[#131c31] border border-[#24324d] rounded-xl w-full max-w-lg shadow-2xl overflow-hidden my-auto">
        <div className="px-5 py-4 border-b border-[#24324d] flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-50">
              {editingProduct ? "Edit Produk Top-Up" : "Tambah Produk Baru"}
            </h3>
            <p className="text-xs text-slate-400">
              Data tersimpan ke database cloud &amp; thumbnail ke Object Storage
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

        <form onSubmit={handleFormSubmit} className="p-5 space-y-4">
          {error && (
            <div className="rounded-lg px-3 py-2 text-xs bg-red-500/10 border border-red-500/30 text-red-300">
              {error}
            </div>
          )}

          {/* Cloud Object Storage Upload */}
          <div className="flex items-center gap-4 p-3 rounded-lg bg-[#0b1120] border border-[#24324d]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewSrc}
              alt="Preview produk"
              className="w-14 h-14 rounded-lg object-cover border border-[#24324d] shrink-0"
            />
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-200">
                <Upload className="w-3.5 h-3.5 text-blue-400" />
                <span>Thumbnail Produk (Cloud Object Storage)</span>
              </div>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                disabled={uploading}
                className="block w-full text-xs text-slate-400 file:mr-2 file:py-1 file:px-2.5 file:rounded-md file:border-0 file:text-xs file:font-medium file:bg-[#1a2540] file:text-slate-200 cursor-pointer"
              />
              <p className="text-xs font-mono truncate text-slate-500">
                {uploading
                  ? "Mengunggah ke bucket product-images..."
                  : imageUrl
                  ? "Gambar kustom tersimpan di Cloud Storage"
                  : "Menggunakan ikon default kategori game"}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-slate-400">
                Game / Kategori
              </label>
              <select
                value={game}
                onChange={(e) => setGame(e.target.value)}
                className="w-full rounded-lg bg-[#0b1120] border border-[#24324d] px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
              >
                {GAME_OPTIONS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-slate-400">
                Kode SKU
              </label>
              <input
                type="text"
                required
                value={sku}
                onChange={(e) => setSku(e.target.value.toUpperCase())}
                placeholder="Contoh: MLBB-514"
                className="w-full rounded-lg bg-[#0b1120] border border-[#24324d] px-3 py-2 text-sm font-mono uppercase text-slate-100 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium text-slate-400">
              Nama Item / Nominal
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: 514 Diamonds"
              className="w-full rounded-lg bg-[#0b1120] border border-[#24324d] px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-slate-400">
                Harga Modal (Rp)
              </label>
              <input
                type="number"
                min={0}
                required
                value={costPrice}
                onChange={(e) => setCostPrice(Number(e.target.value))}
                className="w-full rounded-lg bg-[#0b1120] border border-[#24324d] px-3 py-2 text-sm tabular-nums text-slate-100 focus:outline-none focus:border-blue-500"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-slate-400">
                Harga Jual (Rp)
              </label>
              <input
                type="number"
                min={0}
                required
                value={sellPrice}
                onChange={(e) => setSellPrice(Number(e.target.value))}
                className="w-full rounded-lg bg-[#0b1120] border border-[#24324d] px-3 py-2 text-sm tabular-nums text-slate-100 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="text-xs text-slate-400">
            Estimasi margin per transaksi:{" "}
            <span
              className={`font-semibold tabular-nums ${
                margin >= 0 ? "text-emerald-400" : "text-red-400"
              }`}
            >
              {formatRp(margin)} ({marginPct}%)
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-slate-400">
                Stok
              </label>
              <input
                type="number"
                min={0}
                required
                value={stock}
                onChange={(e) => setStock(Number(e.target.value))}
                className="w-full rounded-lg bg-[#0b1120] border border-[#24324d] px-3 py-2 text-sm tabular-nums text-slate-100 focus:outline-none focus:border-blue-500"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-slate-400">
                Min. Alert
              </label>
              <input
                type="number"
                min={1}
                required
                value={minStock}
                onChange={(e) => setMinStock(Number(e.target.value))}
                className="w-full rounded-lg bg-[#0b1120] border border-[#24324d] px-3 py-2 text-sm tabular-nums text-slate-100 focus:outline-none focus:border-blue-500"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-slate-400">
                Status
              </label>
              <select
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as "active" | "inactive")
                }
                className="w-full rounded-lg bg-[#0b1120] border border-[#24324d] px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
              >
                <option value="active">Aktif</option>
                <option value="inactive">Nonaktif</option>
              </select>
            </div>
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
              disabled={saving || uploading}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-blue-500 hover:bg-blue-600 text-white disabled:opacity-50 cursor-pointer"
            >
              {saving ? "Menyimpan..." : "Simpan Produk"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
