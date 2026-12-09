import type { SupabaseClient } from "@supabase/supabase-js";
import {
  compararDias,
  diaCalendarioMexico,
  mesAnterior,
  partesMexico,
  ultimoDiaMes,
  type DiaCalendario,
} from "./fechas";

export const NOMBRES_MESES = [
  "",
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

export type Periodo = {
  anio: number;
  mes: number;
};

export type AlertaCaptura = {
  asignacionId: number;
  nombre: string;
  matricula: string | null;
  secretaria: string;
  anio: number;
  mes: number;
  nombreMes: string;
  activa: boolean;
};

export function mesEnRevision(hoy: DiaCalendario): Periodo | null {
  if (hoy.dia < 15) return null;
  return mesAnterior(hoy.anio, hoy.mes);
}

export function ultimoMesRevisable(hoy: DiaCalendario): Periodo {
  const anterior = mesAnterior(hoy.anio, hoy.mes);
  if (hoy.dia >= 15) return anterior;
  return mesAnterior(anterior.anio, anterior.mes);
}

function periodoNoPosterior(origen: Periodo, limite: Periodo) {
  return (
    origen.anio < limite.anio ||
    (origen.anio === limite.anio && origen.mes <= limite.mes)
  );
}

export function mesesDesdeHasta(desde: Periodo, hasta: Periodo): Periodo[] {
  if (!periodoNoPosterior(desde, hasta)) return [];

  const periodos: Periodo[] = [];
  let anio = desde.anio;
  let mes = desde.mes;

  while (periodoNoPosterior({ anio, mes }, hasta)) {
    periodos.push({ anio, mes });
    if (periodos.length > 240) break;
    if (mes === 12) {
      anio += 1;
      mes = 1;
    } else {
      mes += 1;
    }
  }

  return periodos;
}

export function periodosObligatorios(opciones: {
  hoy: DiaCalendario;
  estadoPrestacion: string | null | undefined;
  fechaActivacion: string | null | undefined;
  fechaTermino: string | null | undefined;
  fechaBaja: string | null | undefined;
}): Periodo[] {
  const activacion = diaCalendarioMexico(opciones.fechaActivacion);
  if (!activacion) return [];

  const limite = ultimoMesRevisable(opciones.hoy);

  return mesesDesdeHasta(
    { anio: activacion.anio, mes: activacion.mes },
    limite,
  ).filter((periodo) =>
    debiaRegistrarHoras({
      estadoPrestacion: opciones.estadoPrestacion,
      fechaActivacion: opciones.fechaActivacion,
      fechaTermino: opciones.fechaTermino,
      fechaBaja: opciones.fechaBaja,
      anio: periodo.anio,
      mes: periodo.mes,
    }),
  );
}

export function debiaRegistrarHoras(opciones: {
  estadoPrestacion: string | null | undefined;
  fechaActivacion: string | null | undefined;
  fechaTermino: string | null | undefined;
  fechaBaja: string | null | undefined;
  anio: number;
  mes: number;
}) {
  const estado = opciones.estadoPrestacion;
  if (
    estado !== "Activa" &&
    estado !== "Finalizada" &&
    estado !== "Dada de baja"
  ) {
    return false;
  }

  const inicio = diaCalendarioMexico(opciones.fechaActivacion);
  if (!inicio) return false;

  const finMes = ultimoDiaMes(opciones.anio, opciones.mes);
  const inicioMes: DiaCalendario = {
    anio: opciones.anio,
    mes: opciones.mes,
    dia: 1,
  };

  if (compararDias(inicio, finMes) > 0) return false;

  if (estado === "Activa") return true;

  const cierre = diaCalendarioMexico(
    estado === "Dada de baja" ? opciones.fechaBaja : opciones.fechaTermino,
  );

  if (!cierre) return false;

  return compararDias(cierre, inicioMes) >= 0;
}

function uno<T>(valor: T | T[] | null | undefined) {
  if (Array.isArray(valor)) return valor[0] ?? null;
  return valor ?? null;
}

export async function cargarAlertasCaptura(
  supabase: SupabaseClient,
  hoy = partesMexico(),
): Promise<AlertaCaptura[]> {
  try {
    return await consultarAlertasCaptura(supabase, hoy);
  } catch (error) {
    console.error("No fue posible consultar las capturas pendientes:", error);
    return [];
  }
}

async function consultarAlertasCaptura(
  supabase: SupabaseClient,
  hoy: ReturnType<typeof partesMexico>,
): Promise<AlertaCaptura[]> {
  const { data: asignaciones, error: errorAsignaciones } = await supabase
    .from("asignaciones")
    .select(`
      id,
      solicitud_id,
      necesidad_id,
      estado,
      estado_prestacion,
      fecha_activacion,
      fecha_termino,
      fecha_baja
    `)
    .eq("estado", "Autorizada")
    .in("estado_prestacion", ["Activa", "Finalizada", "Dada de baja"]);

  if (errorAsignaciones || !asignaciones) return [];

  const candidatas = asignaciones.filter(
    (asignacion) =>
      periodosObligatorios({
        hoy,
        estadoPrestacion: asignacion.estado_prestacion,
        fechaActivacion: asignacion.fecha_activacion,
        fechaTermino: asignacion.fecha_termino,
        fechaBaja: asignacion.fecha_baja,
      }).length > 0,
  );

  if (candidatas.length === 0) return [];

  const asignacionIds = candidatas.map((asignacion) => asignacion.id);
  const solicitudIds = candidatas.map((asignacion) => asignacion.solicitud_id);
  const necesidadIds = candidatas
    .map((asignacion) => asignacion.necesidad_id)
    .filter(Boolean);

  const [{ data: solicitudes }, { data: necesidades }, { data: registros }] =
    await Promise.all([
      supabase
        .from("solicitudes")
        .select("id, nombre, matricula")
        .in("id", solicitudIds),
      necesidadIds.length > 0
        ? supabase
            .from("necesidades")
            .select("id, area_id, areas(nombre)")
            .in("id", necesidadIds)
        : Promise.resolve({ data: [] }),
      supabase
        .from("registro_horas")
        .select("asignacion_id, anio, mes")
        .in("asignacion_id", asignacionIds),
    ]);

  const capturados = new Set(
    (registros ?? []).map(
      (registro) =>
        `${registro.asignacion_id}-${registro.anio}-${registro.mes}`,
    ),
  );

  const alertas: AlertaCaptura[] = [];
  const vistas = new Set<string>();

  for (const asignacion of candidatas) {
    const solicitud = (solicitudes ?? []).find(
      (item) => item.id === asignacion.solicitud_id,
    );
    const necesidad = (necesidades ?? []).find(
      (item) => item.id === asignacion.necesidad_id,
    );
    const area = uno(necesidad?.areas);

    for (const periodo of periodosObligatorios({
      hoy,
      estadoPrestacion: asignacion.estado_prestacion,
      fechaActivacion: asignacion.fecha_activacion,
      fechaTermino: asignacion.fecha_termino,
      fechaBaja: asignacion.fecha_baja,
    })) {

      const clave = `${asignacion.id}-${periodo.anio}-${periodo.mes}`;
      if (vistas.has(clave) || capturados.has(clave)) continue;
      vistas.add(clave);

      alertas.push({
        asignacionId: asignacion.id,
        nombre: solicitud?.nombre || "Sin nombre",
        matricula: solicitud?.matricula ?? null,
        secretaria: area?.nombre || "Sin Secretaría",
        anio: periodo.anio,
        mes: periodo.mes,
        nombreMes: NOMBRES_MESES[periodo.mes] || String(periodo.mes),
        activa: asignacion.estado_prestacion === "Activa",
      });
    }
  }

  alertas.sort((a, b) => {
    return (
      b.anio - a.anio ||
      b.mes - a.mes ||
      a.nombre.localeCompare(b.nombre, "es")
    );
  });

  return alertas;
}
