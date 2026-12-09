import {
  compararDias,
  diaCalendarioMexico,
} from "./fechas";

export type RegistroHora = {
  id?: number | null;
  anio: number;
  mes: number;
  horas: number | string | null;
};

export type ResumenHoras = {
  requeridas: number | null;
  acumuladas: number;
  pendientes: number | null;
  porcentaje: number | null;
  completadas: boolean;
  faltaInformacion: boolean;
};

export function horasRequeridasValidas(valor: unknown) {
  if (valor === null || valor === undefined || valor === "") {
    return null;
  }

  const cantidad = typeof valor === "number" ? valor : Number(valor);
  if (!Number.isFinite(cantidad) || cantidad <= 0) {
    return null;
  }

  return cantidad;
}

export function horasAcumuladas(registros: RegistroHora[]) {
  const porPeriodo = new Map<string, { id: number; horas: number }>();

  for (const registro of registros) {
    const cantidad = Number(registro.horas ?? 0);
    const horas = Number.isFinite(cantidad) ? cantidad : 0;
    const id = registro.id ?? 0;
    const clave = `${registro.anio}-${registro.mes}`;
    const anterior = porPeriodo.get(clave);

    if (!anterior || id >= anterior.id) {
      porPeriodo.set(clave, { id, horas });
    }
  }

  let total = 0;
  for (const periodo of porPeriodo.values()) {
    total += periodo.horas;
  }

  return total;
}

export function resumenHoras(
  requeridas: unknown,
  registros: RegistroHora[],
): ResumenHoras {
  const acumuladas = horasAcumuladas(registros);
  const validas = horasRequeridasValidas(requeridas);

  if (validas === null) {
    return {
      requeridas: null,
      acumuladas,
      pendientes: null,
      porcentaje: null,
      completadas: false,
      faltaInformacion: true,
    };
  }

  return {
    requeridas: validas,
    acumuladas,
    pendientes: Math.max(validas - acumuladas, 0),
    porcentaje: (acumuladas / validas) * 100,
    completadas: acumuladas >= validas,
    faltaInformacion: false,
  };
}

export function anchoAvance(porcentaje: number | null) {
  if (porcentaje === null || !Number.isFinite(porcentaje)) return 0;
  return Math.min(Math.max(porcentaje, 0), 100);
}

export function textoPorcentaje(porcentaje: number | null, decimales = 1) {
  if (porcentaje === null) return "Falta información";
  return `${porcentaje.toFixed(decimales)}%`;
}

export function validarTerminacion(opciones: {
  fechaActivacion: string | null | undefined;
  fechaRecepcion: string;
  resumen: ResumenHoras;
}) {
  if (!opciones.fechaActivacion) {
    return "No se puede registrar la terminación sin la carta de presentación.";
  }

  if (!opciones.fechaRecepcion) {
    return "Registre la fecha de recepción de la carta de terminación.";
  }

  const presentacion = diaCalendarioMexico(opciones.fechaActivacion);
  const recepcion = diaCalendarioMexico(opciones.fechaRecepcion);

  if (!presentacion || !recepcion) {
    return "La fecha de terminación no es válida.";
  }

  if (compararDias(recepcion, presentacion) < 0) {
    return "La fecha de terminación no puede ser anterior a la fecha de presentación.";
  }

  if (opciones.resumen.faltaInformacion) {
    return "No se puede finalizar la prestación porque la solicitud no tiene horas requeridas válidas.";
  }

  if (!opciones.resumen.completadas) {
    return "No se puede finalizar la prestación porque las horas acumuladas no cubren las horas requeridas.";
  }

  return null;
}
