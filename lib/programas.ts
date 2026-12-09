import type { SupabaseClient } from "@supabase/supabase-js";

export type ProgramaOficial = {
  id: number;
  clave: string;
  nombre: string;
  nombre_documento: string;
  dependencia_id: number | null;
  area_id: number | null;
  dependencia_nombre: string | null;
  perfiles: string[];
};

type FilaPrograma = {
  id: number;
  clave: string;
  nombre: string;
  nombre_documento: string;
  dependencia_id: number | null;
  area_id: number | null;
  dependencias: { nombre?: string } | { nombre?: string }[] | null;
  programas_perfiles: { nombre: string }[] | null;
};

export async function consultarProgramas(
  supabase: SupabaseClient,
  opciones: { dependenciaId?: number | null; areaId?: number | null } = {},
) {
  let consulta = supabase
    .from("programas_servicio")
    .select(
      "id, clave, nombre, nombre_documento, dependencia_id, area_id, dependencias(nombre), programas_perfiles(nombre)",
    )
    .order("nombre_documento", { ascending: true });

  if (opciones.dependenciaId) {
    consulta = consulta.eq("dependencia_id", opciones.dependenciaId);
  } else if (opciones.areaId) {
    consulta = consulta.eq("area_id", opciones.areaId);
  }

  const { data, error } = await consulta;
  const programas = ((data ?? []) as FilaPrograma[]).map((fila) => {
    const dependencia = Array.isArray(fila.dependencias)
      ? fila.dependencias[0]
      : fila.dependencias;
    return {
      id: fila.id,
      clave: fila.clave,
      nombre: fila.nombre,
      nombre_documento: fila.nombre_documento,
      dependencia_id: fila.dependencia_id,
      area_id: fila.area_id,
      dependencia_nombre: dependencia?.nombre ?? null,
      perfiles: (fila.programas_perfiles ?? [])
        .map((perfil) => perfil.nombre)
        .sort((a, b) => a.localeCompare(b, "es")),
    } satisfies ProgramaOficial;
  });

  return { programas, error };
}
