import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

function htmlPage(title: string, message: string, ok: boolean) {
  const accent = ok ? "#34d399" : "#f87171";
  return new NextResponse(
    `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title} — MechaCloud Inventory</title>
</head>
<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0b1120;color:#f8fafc;font-family:system-ui,-apple-system,sans-serif;padding:24px;">
  <div style="max-width:460px;width:100%;background:#131c31;border:1px solid #24324d;border-radius:14px;padding:28px;text-align:center;">
    <div style="width:12px;height:12px;border-radius:999px;background:${accent};margin:0 auto 14px;"></div>
    <h1 style="margin:0 0 10px;font-size:20px;">${title}</h1>
    <p style="margin:0 0 22px;font-size:14px;color:#94a3b8;line-height:1.5;">${message}</p>
    <a href="/" style="display:inline-block;padding:10px 20px;background:#3b82f6;color:#ffffff;text-decoration:none;border-radius:8px;font-size:13px;font-weight:600;">Kembali ke MechaCloud</a>
  </div>
</body>
</html>`,
    {
      status: ok ? 200 : 400,
      headers: { "Content-Type": "text/html; charset=utf-8" },
    }
  );
}

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token")?.trim() || "";
  const action = req.nextUrl.searchParams.get("action")?.trim() || "approve";

  if (!token) {
    return htmlPage("Token Tidak Valid", "Token verifikasi tidak ditemukan.", false);
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!supabaseUrl || !serviceKey) {
    return htmlPage(
      "Konfigurasi Server Belum Lengkap",
      "SUPABASE_SERVICE_ROLE_KEY belum diatur di Environment Variables.",
      false
    );
  }

  const adminClient = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  });

  const { data: profile, error } = await adminClient
    .from("profiles")
    .select("id, full_name, email, role, approval_status")
    .eq("approval_token", token)
    .maybeSingle();

  if (error || !profile) {
    return htmlPage(
      "Link Kadaluarsa atau Tidak Valid",
      "Permintaan persetujuan Owner ini sudah diproses atau token tidak ditemukan.",
      false
    );
  }

  const nextStatus = action === "reject" ? "rejected" : "approved";

  const { error: updateErr } = await adminClient
    .from("profiles")
    .update({ approval_status: nextStatus, approval_token: null })
    .eq("id", profile.id);

  if (updateErr) {
    return htmlPage(
      "Gagal Memperbarui Status",
      updateErr.message,
      false
    );
  }

  if (nextStatus === "approved") {
    return htmlPage(
      "Akun Owner Disetujui",
      `Akun <strong>${profile.full_name}</strong> (${profile.email}) telah disetujui dan kini dapat mengakses Portal Admin sebagai Owner.`,
      true
    );
  }

  return htmlPage(
    "Permintaan Owner Ditolak",
    `Pendaftaran akun Owner untuk <strong>${profile.full_name}</strong> (${profile.email}) telah ditolak.`,
    true
  );
}
