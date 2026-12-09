import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

function secretoValido(encabezado: string, secreto: string) {
  const recibido = encabezado.replace(/^Bearer\s+/i, "").trim();
  const a = Buffer.from(recibido);
  const b = Buffer.from(secreto);

  if (a.length === 0 || a.length !== b.length) return false;

  return timingSafeEqual(a, b);
}

export async function GET(request: Request) {
  const secreto = process.env.CRON_SECRET;

  if (!secreto || !secretoValido(request.headers.get("authorization") ?? "", secreto)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase.rpc("generar_alertas_captura_horas");

    if (error) {
      console.error("No fue posible revisar la captura mensual:", error.message);
      return NextResponse.json(
        { error: "No fue posible revisar la captura mensual." },
        { status: 500 },
      );
    }

    return NextResponse.json({ alertasNuevas: data ?? 0 });
  } catch (error) {
    console.error("No fue posible revisar la captura mensual:", error);
    return NextResponse.json(
      { error: "No fue posible revisar la captura mensual." },
      { status: 500 },
    );
  }
}
