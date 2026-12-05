"use client";

import React, { useState } from "react";
import { Box, Lock, Mail, ShieldCheck, User } from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase";
import {
  requestOwnerApprovalEmail,
  signInSupabase,
  signUpSupabase,
} from "@/lib/inventoryService";
import { Role, UserProfile } from "@/types/inventory";

interface LoginViewProps {
  onSuccess: (profile: UserProfile) => void;
  onDemoLogin: (role: Role) => void;
}

export default function LoginView({ onSuccess, onDemoLogin }: LoginViewProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("customer");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);

    if (!isSupabaseConfigured) {
      onDemoLogin(role);
      return;
    }

    setLoading(true);
    try {
      if (mode === "login") {
        const profile = await signInSupabase(email, password);
        if (profile) onSuccess(profile);
      } else {
        if (!fullName.trim()) {
          setMessage({ type: "error", text: "Nama lengkap wajib diisi." });
          return;
        }
        const res = await signUpSupabase(
          fullName.trim(),
          email,
          password,
          role
        );
        if (role === "owner") {
          const approvalRes = await requestOwnerApprovalEmail(
            email,
            fullName.trim()
          ).catch(() => ({ sent: false, reason: "Gagal menghubungi server email." }));
          if (res.needsConfirmation) {
            setMessage({
              type: "success",
              text: approvalRes.sent
                ? "Registrasi berhasil! Link verifikasi telah dikirim ke email Anda & permintaan persetujuan Owner telah dikirim ke email Owner utama."
                : `Registrasi berhasil! Cek email Anda untuk verifikasi. (Info approval Owner: ${approvalRes.reason || "belum terkirim"})`,
            });
          } else if (res.profile) {
            onSuccess(res.profile);
          }
        } else if (res.needsConfirmation) {
          setMessage({
            type: "success",
            text: "Registrasi berhasil! Cek inbox email untuk verifikasi (atau matikan Confirm Email di Supabase Auth -> Providers -> Email).",
          });
        } else if (res.profile) {
          onSuccess(res.profile);
        }
      }
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal melakukan autentikasi.",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 bg-[#0b1120] text-slate-100">
      <div className="w-full max-w-md bg-[#131c31] border border-[#24324d] rounded-2xl p-6 sm:p-8 shadow-xl space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-xl bg-blue-500 text-white mx-auto flex items-center justify-center shadow-md shadow-blue-500/20">
            <Box className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-50">
            MechaCloud Inventory
          </h1>
          <p className="text-xs text-slate-400">
            PT Mecha Digital Nusantara &mdash; Portal Top-Up &amp; Inventori Cloud
          </p>
        </div>

        {isSupabaseConfigured && (
          <div className="grid grid-cols-2 p-1 rounded-lg bg-[#0b1120] border border-[#24324d] text-xs">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setMessage(null);
              }}
              className={`py-1.5 rounded-md font-semibold transition-colors ${
                mode === "login"
                  ? "bg-blue-500 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Masuk (Login)
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setMessage(null);
              }}
              className={`py-1.5 rounded-md font-semibold transition-colors ${
                mode === "register"
                  ? "bg-blue-500 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Daftar Akun Demo
            </button>
          </div>
        )}

        {message && (
          <div
            className={`rounded-lg px-3.5 py-2.5 text-xs border ${
              message.type === "error"
                ? "bg-red-500/10 border-red-500/30 text-red-300"
                : "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
            }`}
          >
            {message.text}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "register" && isSupabaseConfigured && (
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-400">
                Nama Lengkap
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Masukkan nama lengkap"
                  className="w-full rounded-lg bg-[#0b1120] border border-[#24324d] pl-9 pr-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-400">
              Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Masukkan email"
                className="w-full rounded-lg bg-[#0b1120] border border-[#24324d] pl-9 pr-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-400">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan sandi"
                className="w-full rounded-lg bg-[#0b1120] border border-[#24324d] pl-9 pr-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {(mode === "register" || !isSupabaseConfigured) && (
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-400">
                Role Akses (RBAC)
              </label>
              <div className="relative">
                <ShieldCheck className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as Role)}
                  className="w-full rounded-lg bg-[#0b1120] border border-[#24324d] pl-9 pr-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
                >
                  <option value="customer">Pelanggan (Beli Top-Up &amp; Profil)</option>
                  <option value="owner">Owner / Super Admin (Akses Penuh)</option>
                  <option value="staff">Staff Admin (Operasional Stok)</option>
                </select>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg py-2.5 text-sm font-semibold bg-blue-500 hover:bg-blue-600 text-white transition-colors disabled:opacity-50 cursor-pointer"
          >
            {loading
              ? "Memproses..."
              : mode === "register" && isSupabaseConfigured
              ? "Daftar & Masuk ke Cloud"
              : "Masuk ke MechaCloud"}
          </button>
        </form>

        {!isSupabaseConfigured && (
          <div className="pt-4 border-t border-[#24324d] space-y-2.5">
            <p className="text-xs text-center text-slate-400">
              Mode Demo Lokal (tanpa env Supabase) &mdash; akses cepat:
            </p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => onDemoLogin("customer")}
                className="rounded-lg px-2.5 py-2 text-xs font-semibold bg-blue-500/15 border border-blue-500/40 hover:bg-blue-500/25 text-blue-300 cursor-pointer"
              >
                Demo Pelanggan
              </button>
              <button
                type="button"
                onClick={() => onDemoLogin("owner")}
                className="rounded-lg px-2.5 py-2 text-xs font-medium bg-[#1a2540] border border-[#24324d] hover:bg-[#223052] text-slate-100 cursor-pointer"
              >
                Demo Owner
              </button>
              <button
                type="button"
                onClick={() => onDemoLogin("staff")}
                className="rounded-lg px-2.5 py-2 text-xs font-medium bg-[#1a2540] border border-[#24324d] hover:bg-[#223052] text-slate-100 cursor-pointer"
              >
                Demo Staff
              </button>
            </div>
          </div>
        )}

        <div className="flex items-center justify-center gap-2 text-xs text-slate-400 pt-1">
          <span className="w-2 h-2 rounded-full bg-emerald-400" />
          <span>Sistem Inventori Terpusat &bull; Akses Aman HTTPS</span>
        </div>
      </div>
    </div>
  );
}
