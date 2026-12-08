import { promises as fs } from "node:fs";
import path from "node:path";

import { NextResponse } from "next/server";

import { localPath, storageMode, verifyLocalUrl } from "@/lib/storage";

/**
 * Stocarea locală pentru dev (fără R2). Imită URL-urile semnate R2:
 * PUT încarcă, GET descarcă. În producție nu există.
 */
function guard() {
  return storageMode() === "local" ? null : NextResponse.json({ error: "Not found." }, { status: 404 });
}

export async function PUT(req: Request) {
  const blocked = guard();
  if (blocked) return blocked;
  const params = verifyLocalUrl(new URL(req.url).searchParams, "put");
  if (!params) return NextResponse.json({ error: "Invalid or expired URL." }, { status: 403 });

  if ((req.headers.get("content-type") ?? "") !== params.get("type")) {
    return NextResponse.json({ error: "Content-Type mismatch." }, { status: 400 });
  }
  const data = Buffer.from(await req.arrayBuffer());
  if (data.length !== Number(params.get("size"))) {
    return NextResponse.json({ error: "Size mismatch." }, { status: 400 });
  }
  const file = localPath(params.get("key")!);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, data);
  return new NextResponse(null, { status: 200 });
}

export async function GET(req: Request) {
  const blocked = guard();
  if (blocked) return blocked;
  const params = verifyLocalUrl(new URL(req.url).searchParams, "get");
  if (!params) return NextResponse.json({ error: "Invalid or expired URL." }, { status: 403 });
  try {
    const data = await fs.readFile(localPath(params.get("key")!));
    return new NextResponse(new Uint8Array(data), {
      headers: {
        "Content-Type": params.get("type")!,
        "Content-Disposition": params.get("disposition")!,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, max-age=300",
      },
    });
  } catch {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
}
