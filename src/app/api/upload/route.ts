export const dynamic = "force-dynamic";
import { auth } from "@clerk/nextjs/server";
import { put } from "@vercel/blob";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const form = await req.formData();
  const file = form.get("file") as File | null;
  if (!file) return NextResponse.json({ error: "Nenhum arquivo enviado" }, { status: 400 });

  const ALLOWED_TYPES: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png":  "png",
    "image/webp": "webp",
    "image/gif":  "gif",
  };
  const ext = ALLOWED_TYPES[file.type];
  if (!ext) return NextResponse.json({ error: "Tipo de arquivo não permitido. Use JPEG, PNG, WebP ou GIF." }, { status: 400 });
  if (file.size > 10 * 1024 * 1024) return NextResponse.json({ error: "Arquivo muito grande. Máximo 10MB." }, { status: 400 });
  try {
    const blob = await put(`logos/${userId}/${Date.now()}.${ext}`, file, { access: "public", contentType: file.type });
    return NextResponse.json({ url: blob.url });
  } catch (e) {
    console.error("[POST /api/upload]", e);
    return NextResponse.json({ error: "Falha no upload. Verifique se o Vercel Blob está configurado (BLOB_READ_WRITE_TOKEN)." }, { status: 500 });
  }
}
