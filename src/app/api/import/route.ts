import { NextResponse } from "next/server";
import { previewImport } from "@/lib/uber/preview";

export const runtime = "nodejs";

/** Previzualizare: citește fișierele și arată ce a recunoscut. Nu scrie nimic. */
export async function POST(req: Request) {
  const form = await req.formData();
  const files = await Promise.all(
    form
      .getAll("files")
      .filter((v): v is File => v instanceof File)
      .map(async (f) => ({ name: f.name, data: new Uint8Array(await f.arrayBuffer()) })),
  );
  if (files.length === 0) return NextResponse.json({ error: "Niciun fișier" }, { status: 400 });
  return NextResponse.json({ items: await previewImport(files) });
}
