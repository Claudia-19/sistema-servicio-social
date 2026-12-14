import { componerNombre, separarNombreRegistrado } from "@/lib/solicitud";

function normalizar(valor: string) {
  return valor
    .trim()
    .toLocaleLowerCase("es")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ");
}

export function textoLimpio(valor: string | null | undefined) {
  const limpio = valor?.trim() ?? "";
  if (!limpio || limpio === "null" || limpio === "undefined") return "";
  return limpio;
}

/**
 * El campo solicitudes.nombre guarda el nombre completo.
 * Los apellidos también se guardan por separado, así que no deben
 * volver a concatenarse sobre ese campo.
 */
export function nombreCompletoCarta(solicitud: {
  nombre?: string | null;
  nombres?: string | null;
  apellido_paterno?: string | null;
  apellido_materno?: string | null;
}) {
  const partes = separarNombreRegistrado(solicitud);

  if (partes.nombres) {
    return componerNombre(
      partes.nombres,
      partes.apellidoPaterno,
      partes.apellidoMaterno,
    );
  }

  const historico = textoLimpio(solicitud.nombre);
  if (historico) return historico;
  if (partes.nombreHistorico) return partes.nombreHistorico;

  return componerNombre(
    "",
    partes.apellidoPaterno,
    partes.apellidoMaterno,
  );
}

export function etiquetaNivelAcademico(valor: string | null | undefined) {
  const limpio = textoLimpio(valor);
  if (!limpio) return "";

  const clave = normalizar(limpio);
  if (clave === "licenciatura" || clave === "lic") return "Licenciatura";
  if (clave === "bachillerato" || clave === "bachiller") return "Bachillerato";
  return limpio;
}

export function nivelUnico(
  filas: { nivel_academico?: string | null }[] | null | undefined,
) {
  const etiquetas = [
    ...new Set(
      (filas ?? [])
        .map((fila) => etiquetaNivelAcademico(fila.nivel_academico))
        .filter(Boolean),
    ),
  ];

  return etiquetas.length === 1 ? etiquetas[0] : "";
}

export function etiquetaTramite(valor: string | null | undefined) {
  const limpio = textoLimpio(valor);
  const clave = normalizar(limpio);

  if (clave === "servicio social") return "Servicio Social";
  if (clave === "practicas profesionales") return "Prácticas Profesionales";
  if (clave === "estadia") return "Estadía";
  return limpio;
}

/**
 * La asignación autorizada manda.
 * El área de trabajo de esa vacante es la adscripción definitiva.
 * La secretaría de la misma vacante se usa cuando no hay área de trabajo.
 */
export function areaDeAsignacionDefinitiva(datos: {
  areaTrabajo?: string | null;
  secretaria?: string | null;
  areaRespaldo?: string | null;
}) {
  return (
    textoLimpio(datos.areaTrabajo) ||
    textoLimpio(datos.secretaria) ||
    textoLimpio(datos.areaRespaldo)
  );
}
