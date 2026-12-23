import { NextResponse } from "next/server";
import { getPool } from "@/lib/db";
import { previewImport } from "@/lib/uber/preview";
import { commitImport } from "@/lib/uber/commit";

export const runtime = "nodejs";

/** Confirmare: citește din nou fișierele pe server (nu are încredere în ce arată clientul) și le scrie în baza de date. */
export async function POST(req: Request) {
  const form = await req.formData();
  const files = await Promise.all(
    form
      .getAll("files")
      .filter((v): v is File => v instanceof File)
      .map(async (f) => ({ name: f.name, data: new Uint8Array(await f.arrayBuffer()) })),
  );
  if (files.length === 0) return NextResponse.json({ error: "Niciun fișier" }, { status: 400 });

  const items = await previewImport(files);
  const client = await getPool().connect();
  try {
    await client.query("begin");
    const results = await commitImport(client, files, items);
    await client.query("commit");
    return NextResponse.json({ results });
  } catch (e) {
    await client.query("rollback");
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  } finally {
    client.release();
  }
}
