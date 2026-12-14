export type CarreraReferencia = {
  id?: number;
  nombre: string;
  familia_id: number | null;
};

export type PerfilVacante = {
  carrera: string;
  carrera_otra?: string | null;
};

const PREFIJOS = [
  "tecnico superior universitario en",
  "tecnico superior universitario",
  "tecnico en",
  "tecnico",
  "licenciatura en",
  "licenciatura",
  "lic en",
  "lic",
  "ingenieria en",
  "ingenieria de",
  "ingenieria",
  "ing en",
  "ing de",
  "ing",
  "tsu en",
  "tsu",
];

/**
 * Vínculo profesional puntual. No cubre toda el área
 * económico-administrativa: Administración, Derecho o
 * Técnico en Contabilidad no entran por esta relación.
 */
const VINCULO_FINANCIERA_CONTADURIA = {
  financiera: "financiera",
  contaduria: "contaduria",
} as const;

export function normalizarTexto(texto: string) {
  return texto
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\./g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function claveCarrera(texto: string) {
  let clave = normalizarTexto(texto);
  let cambio = true;

  while (cambio && clave) {
    cambio = false;
    for (const prefijo of PREFIJOS) {
      if (clave === prefijo || clave.startsWith(`${prefijo} `)) {
        clave = clave.slice(prefijo.length).trim();
        cambio = true;
        break;
      }
    }
  }

  return clave;
}

function esIngenieriaFinanciera(clave: string) {
  return clave === VINCULO_FINANCIERA_CONTADURIA.financiera;
}

function esLicenciaturaContaduria(clave: string) {
  return (
    clave === VINCULO_FINANCIERA_CONTADURIA.contaduria ||
    clave.startsWith(`${VINCULO_FINANCIERA_CONTADURIA.contaduria} `)
  );
}

export function vinculoProfesional(claveA: string, claveB: string) {
  if (!claveA || !claveB || claveA === claveB) return false;
  return (
    (esIngenieriaFinanciera(claveA) && esLicenciaturaContaduria(claveB)) ||
    (esIngenieriaFinanciera(claveB) && esLicenciaturaContaduria(claveA))
  );
}

export function nombrePerfilVacante(vacante: PerfilVacante) {
  if (vacante.carrera === "Otra") return vacante.carrera_otra?.trim() ?? "";
  return vacante.carrera?.trim() ?? "";
}

function carrerasConClave(catalogo: CarreraReferencia[], clave: string) {
  if (!clave) return [];
  return catalogo.filter((carrera) => claveCarrera(carrera.nombre) === clave);
}

export function familiaUnica(catalogo: CarreraReferencia[], clave: string) {
  const coincidencias = carrerasConClave(catalogo, clave);
  if (coincidencias.length !== 1) return null;
  return coincidencias[0].familia_id;
}

/**
 * true: misma carrera, misma familia ya registrada, o el vínculo
 * Ingeniería Financiera ↔ Licenciatura en Contaduría.
 * false: ambas se identifican y no hay relación.
 * null: no hay datos suficientes para decidir.
 */
export function esCompatible(
  carreraAlumno: string,
  perfilVacante: string,
  catalogo: CarreraReferencia[],
): boolean | null {
  const claveAlumno = claveCarrera(carreraAlumno);
  const claveVacante = claveCarrera(perfilVacante);

  if (!claveAlumno || !claveVacante) return null;
  if (claveAlumno === claveVacante) return true;
  if (vinculoProfesional(claveAlumno, claveVacante)) return true;

  const familiaAlumno = familiaUnica(catalogo, claveAlumno);
  const familiaVacante = familiaUnica(catalogo, claveVacante);

  if (familiaAlumno == null || familiaVacante == null) return null;
  return familiaAlumno === familiaVacante;
}

export function nombresCompatibles(
  perfil: string,
  catalogo: CarreraReferencia[],
) {
  const clavePerfil = claveCarrera(perfil);
  if (!clavePerfil) return [];

  const vistos = new Set<string>();
  const nombres: string[] = [];

  for (const carrera of catalogo) {
    const clave = claveCarrera(carrera.nombre);
    if (!clave || clave === clavePerfil || vistos.has(clave)) continue;
    if (esCompatible(carrera.nombre, perfil, catalogo) !== true) continue;
    vistos.add(clave);
    nombres.push(carrera.nombre);
  }

  return nombres.sort((a, b) => a.localeCompare(b, "es"));
}

export function textoCarrerasCompatibles(
  perfil: string,
  catalogo: CarreraReferencia[],
) {
  return nombresCompatibles(perfil, catalogo).join(", ");
}

/** Conserva el nombre capturado. No lo sustituye por una carrera compatible. */
export function conservarCarreraSolicitud(carrera: string) {
  return carrera.trim();
}

export function vacantesCompatibles<T extends PerfilVacante & { vacantes_disponibles: number }>(
  carreraAlumno: string,
  vacantes: T[],
  catalogo: CarreraReferencia[],
) {
  return vacantes.filter((vacante) => {
    if (vacante.vacantes_disponibles <= 0) return false;
    return (
      esCompatible(carreraAlumno, nombrePerfilVacante(vacante), catalogo) === true
    );
  });
}
