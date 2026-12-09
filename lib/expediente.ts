export function estadoExpediente(
  estadoPrestacion: string | null | undefined,
) {
  if (
    estadoPrestacion === "Pendiente de activación" ||
    estadoPrestacion === "Activa"
  ) {
    return "ABIERTO";
  }

  if (
    estadoPrestacion === "Finalizada" ||
    estadoPrestacion === "Dada de baja"
  ) {
    return "CERRADO";
  }

  return null;
}

export function situacionEstudiante(
  estadoPrestacion: string | null | undefined,
) {
  if (estadoPrestacion === "Pendiente de activación") {
    return "Pendiente de formalización";
  }

  if (estadoPrestacion === "Activa") {
    return "Activo";
  }

  if (
    estadoPrestacion === "Finalizada" ||
    estadoPrestacion === "Dada de baja"
  ) {
    return "Inactivo";
  }

  return null;
}
