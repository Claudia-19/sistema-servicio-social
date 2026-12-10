export const HORARIO_MATUTINO = "Matutino (8:30-12:30)";
export const HORARIO_VESPERTINO = "Vespertino (12:30-16:30)";
export const HORARIO_OTRO = "Otro";
export const LIMITE_HORARIO = 100;
export const LEYENDA_HORARIO =
  "El horario deberá estar comprendido entre las 8:30 a. m. y las 4:30 p. m.";
export const PLACEHOLDER_HORARIO = "Escribe el horario que puedes cubrir...";

export const OPCIONES_HORARIO = [
  {
    valor: HORARIO_MATUTINO,
    etiqueta: "Matutino (8:30 a. m. - 12:30 p. m.)",
  },
  {
    valor: HORARIO_VESPERTINO,
    etiqueta: "Vespertino (12:30 p. m. - 4:30 p. m.)",
  },
] as const;

const HORARIOS_CATALOGO = new Set<string>([
  HORARIO_MATUTINO,
  HORARIO_VESPERTINO,
]);

export function partirHorario(valor: string | null | undefined) {
  const texto = (valor ?? "").trim();
  if (HORARIOS_CATALOGO.has(texto)) {
    return { seleccion: texto, detalle: "" };
  }
  if (!texto) {
    return { seleccion: "", detalle: "" };
  }
  return { seleccion: HORARIO_OTRO, detalle: texto };
}

export function horarioParaGuardar(seleccion: string, detalle: string) {
  if (seleccion === HORARIO_OTRO) return detalle.trim();
  return seleccion.trim();
}

export function validarHorarioGuardado(valor: string) {
  const texto = valor.trim();
  if (!texto || texto === HORARIO_OTRO) return "Especifique el horario.";
  if (texto.length > LIMITE_HORARIO) {
    return `El horario no puede exceder ${LIMITE_HORARIO} caracteres.`;
  }
  return "";
}

export function validarHorarioCapturado(
  seleccion: string,
  detalle: string,
  mensajeVacio: string,
) {
  if (
    seleccion !== HORARIO_MATUTINO &&
    seleccion !== HORARIO_VESPERTINO &&
    seleccion !== HORARIO_OTRO
  ) {
    return "Seleccione un horario.";
  }
  if (seleccion === HORARIO_OTRO && !detalle.trim()) return mensajeVacio;
  return validarHorarioGuardado(horarioParaGuardar(seleccion, detalle));
}

export function etiquetaHorario(valor: string | null | undefined) {
  const texto = (valor ?? "").trim();
  const opcion = OPCIONES_HORARIO.find((item) => item.valor === texto);
  return opcion ? opcion.etiqueta : texto;
}
