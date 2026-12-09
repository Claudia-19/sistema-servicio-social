export type DiaCalendario = {
  anio: number;
  mes: number;
  dia: number;
};

export function partesMexico(fecha = new Date()): DiaCalendario {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Mexico_City",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(fecha);

  const leer = (tipo: Intl.DateTimeFormatPartTypes) =>
    Number(partes.find((parte) => parte.type === tipo)?.value);

  return {
    anio: leer("year"),
    mes: leer("month"),
    dia: leer("day"),
  };
}

export function diaCalendarioMexico(
  valor: string | null | undefined,
): DiaCalendario | null {
  if (!valor) return null;

  const soloFecha = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor);
  if (soloFecha) {
    return {
      anio: Number(soloFecha[1]),
      mes: Number(soloFecha[2]),
      dia: Number(soloFecha[3]),
    };
  }

  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return null;

  return partesMexico(fecha);
}

export function compararDias(a: DiaCalendario, b: DiaCalendario) {
  return a.anio - b.anio || a.mes - b.mes || a.dia - b.dia;
}

export function mesAnterior(anio: number, mes: number) {
  if (mes === 1) {
    return { anio: anio - 1, mes: 12 };
  }

  return { anio, mes: mes - 1 };
}

export function ultimoDiaMes(anio: number, mes: number): DiaCalendario {
  return {
    anio,
    mes,
    dia: new Date(Date.UTC(anio, mes, 0)).getUTCDate(),
  };
}

export function formatearFechaMexico(
  valor: string | null | undefined,
  vacio = "No registrada",
  month: "2-digit" | "long" = "2-digit",
) {
  const dia = diaCalendarioMexico(valor);
  if (!dia) return vacio;

  const fecha = new Date(Date.UTC(dia.anio, dia.mes - 1, dia.dia, 12));

  return new Intl.DateTimeFormat("es-MX", {
    timeZone: "UTC",
    day: "2-digit",
    month,
    year: "numeric",
  }).format(fecha);
}
