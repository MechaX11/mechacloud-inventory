import { CustomerOrder, Product, StockLog } from "@/types/inventory";

export const PAYMENT_METHODS = [
  "QRIS (Instan)",
  "Transfer Bank BCA",
  "GoPay / OVO / DANA",
  "Virtual Account Mandiri",
] as const;

export const GAME_OPTIONS = [
  "Mobile Legends",
  "Valorant",
  "Free Fire",
  "Genshin Impact",
  "PUBG Mobile",
  "Steam Wallet",
] as const;

export const GAME_META: Record<
  string,
  { code: string; bg: string; accent: string; barClass: string }
> = {
  "Mobile Legends": {
    code: "ML",
    bg: "#1d4ed8",
    accent: "#60a5fa",
    barClass: "bg-blue-500",
  },
  Valorant: {
    code: "VAL",
    bg: "#be123c",
    accent: "#fb7185",
    barClass: "bg-rose-500",
  },
  "Free Fire": {
    code: "FF",
    bg: "#c2410c",
    accent: "#fdba74",
    barClass: "bg-orange-500",
  },
  "Genshin Impact": {
    code: "GI",
    bg: "#0f766e",
    accent: "#5eead4",
    barClass: "bg-teal-500",
  },
  "PUBG Mobile": {
    code: "PM",
    bg: "#a16207",
    accent: "#fde047",
    barClass: "bg-amber-500",
  },
  "Steam Wallet": {
    code: "STM",
    bg: "#334155",
    accent: "#94a3b8",
    barClass: "bg-slate-400",
  },
};

export function getDefaultGameImage(game: string): string {
  const m = GAME_META[game] || {
    code: "GM",
    bg: "#334155",
    accent: "#94a3b8",
  };
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80">
    <rect width="80" height="80" rx="16" fill="${m.bg}"/>
    <circle cx="64" cy="18" r="22" fill="${m.accent}" opacity="0.22"/>
    <circle cx="16" cy="68" r="18" fill="${m.accent}" opacity="0.16"/>
    <text x="40" y="47" text-anchor="middle" fill="#ffffff" font-family="system-ui,sans-serif" font-weight="800" font-size="22" letter-spacing="1">${m.code}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function formatRp(value: number): string {
  return `Rp ${Number(value || 0).toLocaleString("id-ID")}`;
}

export function formatDateTime(isoOrText: string): string {
  const d = new Date(isoOrText);
  if (Number.isNaN(d.getTime())) return isoOrText;
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "Mei",
    "Jun",
    "Jul",
    "Agu",
    "Sep",
    "Okt",
    "Nov",
    "Des",
  ];
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getDate())} ${months[d.getMonth()]} ${d.getFullYear()}, ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function downloadCSV(
  filename: string,
  headers: string[],
  rows: (string | number)[][]
) {
  const escape = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const csv = [
    headers.map(escape).join(","),
    ...rows.map((r) => r.map(escape).join(",")),
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const SEED_PRODUCTS: Product[] = [
  { id: "p1", game: "Mobile Legends", sku: "MLBB-86", name: "86 Diamonds", costPrice: 19200, sellPrice: 22500, stock: 145, minStock: 30, status: "active", imageUrl: null },
  { id: "p2", game: "Mobile Legends", sku: "MLBB-WDP", name: "Weekly Diamond Pass", costPrice: 26500, sellPrice: 29900, stock: 88, minStock: 25, status: "active", imageUrl: null },
  { id: "p3", game: "Mobile Legends", sku: "MLBB-514", name: "514 Diamonds", costPrice: 118000, sellPrice: 132000, stock: 12, minStock: 15, status: "active", imageUrl: null },
  { id: "p4", game: "Valorant", sku: "VAL-475", name: "475 Valorant Points", costPrice: 51000, sellPrice: 56000, stock: 64, minStock: 20, status: "active", imageUrl: null },
  { id: "p5", game: "Valorant", sku: "VAL-1000", name: "1000 Valorant Points", costPrice: 104000, sellPrice: 112000, stock: 8, minStock: 15, status: "active", imageUrl: null },
  { id: "p6", game: "Free Fire", sku: "FF-140", name: "140 Diamonds", costPrice: 17500, sellPrice: 20500, stock: 110, minStock: 25, status: "active", imageUrl: null },
  { id: "p7", game: "Free Fire", sku: "FF-720", name: "720 Diamonds", costPrice: 88000, sellPrice: 98000, stock: 6, minStock: 15, status: "active", imageUrl: null },
  { id: "p8", game: "Genshin Impact", sku: "GI-WELKIN", name: "Blessing of the Welkin Moon", costPrice: 58000, sellPrice: 65000, stock: 42, minStock: 15, status: "active", imageUrl: null },
  { id: "p9", game: "Genshin Impact", sku: "GI-980", name: "980 Genesis Crystals", costPrice: 179000, sellPrice: 199000, stock: 0, minStock: 10, status: "active", imageUrl: null },
  { id: "p10", game: "PUBG Mobile", sku: "PUBG-325", name: "325 UC Global", costPrice: 69000, sellPrice: 76500, stock: 54, minStock: 15, status: "active", imageUrl: null },
  { id: "p11", game: "Steam Wallet", sku: "STM-60K", name: "Steam Wallet IDR 60.000", costPrice: 61500, sellPrice: 67000, stock: 31, minStock: 10, status: "active", imageUrl: null },
];

export const SEED_LOGS: StockLog[] = [
  { id: "l1", sku: "MLBB-86", productName: "86 Diamonds", adminName: "Rifaldo Firmansyah (Owner)", type: "IN", quantity: 100, prevStock: 45, nextStock: 145, note: "Restock persiapan event M-Series", createdAt: "2026-12-02T06:10:00Z" },
  { id: "l2", sku: "VAL-1000", productName: "1000 Valorant Points", adminName: "Nadia Putri (Staff)", type: "OUT", quantity: 12, prevStock: 20, nextStock: 8, note: "Penjualan shift malam (bundle skin baru)", createdAt: "2026-12-02T05:42:00Z" },
  { id: "l3", sku: "GI-980", productName: "980 Genesis Crystals", adminName: "Nadia Putri (Staff)", type: "OUT", quantity: 10, prevStock: 10, nextStock: 0, note: "Habis terjual saat banner update", createdAt: "2026-12-02T04:15:00Z" },
  { id: "l4", sku: "PUBG-325", productName: "325 UC Global", adminName: "Rifaldo Firmansyah (Owner)", type: "IN", quantity: 40, prevStock: 14, nextStock: 54, note: "Restock rutin distributor resmi", createdAt: "2026-12-01T21:30:00Z" },
];

export const SEED_ORDERS: CustomerOrder[] = [
  {
    id: "ord-1",
    orderCode: "ORD-20261202-A1B2C3",
    customerId: "demo-customer",
    customerName: "Bagas Pratama",
    customerEmail: "pelanggan@mechadigital.co.id",
    customerPhone: "081234567890",
    productId: "p1",
    sku: "MLBB-86",
    productName: "86 Diamonds",
    game: "Mobile Legends",
    quantity: 2,
    unitPrice: 22500,
    totalPrice: 45000,
    gameAccountId: "123456789 (2045)",
    paymentMethod: "QRIS (Instan)",
    note: "Proses cepat ya min",
    status: "completed",
    createdAt: "2026-12-02T07:15:00Z",
  },
];
