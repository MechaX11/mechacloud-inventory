import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { email?: string; fullName?: string };
    const email = (body.email || "").trim().toLowerCase();

    if (!email) {
      return NextResponse.json(
        { sent: false, reason: "Email pendaftar wajib diisi." },
        { status: 400 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
    const resendKey = process.env.RESEND_API_KEY?.trim();
    const ownerEmail = process.env.OWNER_APPROVAL_EMAIL?.trim();
    const fromEmail =
      process.env.RESEND_FROM_EMAIL?.trim() ||
      "MechaCloud Security <onboarding@resend.dev>";

    if (!supabaseUrl || !serviceKey) {
      return NextResponse.json({
        sent: false,
        reason:
          "SUPABASE_SERVICE_ROLE_KEY belum diatur di Environment Variables server.",
      });
    }

    if (!resendKey || !ownerEmail) {
      return NextResponse.json({
        sent: false,
        reason:
          "RESEND_API_KEY atau OWNER_APPROVAL_EMAIL belum diatur di Environment Variables.",
      });
    }

    const adminClient = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false },
    });

    const { data: profile, error: profErr } = await adminClient
      .from("profiles")
      .select("id, full_name, email, role, approval_status, approval_token")
      .eq("email", email)
      .maybeSingle();

    if (profErr || !profile) {
      return NextResponse.json(
        { sent: false, reason: "Profil pendaftar belum ditemukan di database." },
        { status: 404 }
      );
    }

    if (profile.role !== "owner") {
      return NextResponse.json({
        sent: false,
        reason: "Akun ini bukan role Owner.",
      });
    }

    if (profile.approval_status === "approved") {
      return NextResponse.json({
        sent: false,
        reason: "Akun Owner ini sudah disetujui sebelumnya.",
      });
    }

    let token = profile.approval_token as string | null;
    if (!token) {
      token = crypto.randomUUID().replace(/-/g, "");
      await adminClient
        .from("profiles")
        .update({ approval_status: "pending", approval_token: token })
        .eq("id", profile.id);
    }

    const origin = req.nextUrl.origin;
    const approveUrl = `${origin}/api/owner-approval/verify?token=${encodeURIComponent(
      token
    )}&action=approve`;
    const rejectUrl = `${origin}/api/owner-approval/verify?token=${encodeURIComponent(
      token
    )}&action=reject`;

    const displayName = body.fullName?.trim() || profile.full_name || email;

    const html = `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#0b1120;color:#f8fafc;border-radius:12px;border:1px solid #24324d;">
        <h2 style="margin:0 0 8px;color:#60a5fa;">Verifikasi Pendaftaran Akun Owner</h2>
        <p style="margin:0 0 18px;font-size:13px;color:#94a3b8;">MechaCloud Inventory — PT Mecha Digital Nusantara</p>
        <div style="background:#131c31;padding:16px;border-radius:8px;border:1px solid #24324d;margin-bottom:20px;">
          <p style="margin:0 0 6px;font-size:14px;"><strong>Nama Pendaftar:</strong> ${displayName}</p>
          <p style="margin:0 0 6px;font-size:14px;"><strong>Email:</strong> ${profile.email}</p>
          <p style="margin:0;font-size:14px;"><strong>Role Diminta:</strong> Owner (Super Admin)</p>
        </div>
        <p style="font-size:13px;color:#cbd5e1;line-height:1.5;margin-bottom:20px;">
          Seseorang mendaftar sebagai <strong>Owner</strong> di MechaCloud Inventory. Jika Anda mengenal dan menyetujui permintaan ini, klik tombol di bawah:
        </p>
        <div style="display:flex;gap:12px;margin-bottom:20px;">
          <a href="${approveUrl}" style="display:inline-block;padding:10px 18px;background:#2563eb;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:bold;font-size:13px;">Setujui Jadi Owner</a>
          <a href="${rejectUrl}" style="display:inline-block;padding:10px 18px;background:#dc2626;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:bold;font-size:13px;">Tolak Permintaan</a>
        </div>
        <p style="font-size:11px;color:#64748b;margin:0;">
          Jika Anda tidak merasa mengajukan pendaftaran ini, klik "Tolak Permintaan" atau abaikan email ini.
        </p>
      </div>
    `;

    const resendRes = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [ownerEmail],
        subject: `[MechaCloud] Persetujuan Akun Owner: ${displayName}`,
        html,
      }),
    });

    if (!resendRes.ok) {
      const errText = await resendRes.text();
      return NextResponse.json(
        { sent: false, reason: `Gagal mengirim email Resend: ${errText}` },
        { status: 502 }
      );
    }

    return NextResponse.json({ sent: true });
  } catch (err) {
    return NextResponse.json(
      {
        sent: false,
        reason:
          err instanceof Error ? err.message : "Terjadi kesalahan server.",
      },
      { status: 500 }
    );
  }
}
