export const URL_INGRESO_ESTUDIANTE =
  "https://serviciosocial.pachuca.gob.mx/login";

const UBICACION_OFICIAL =
  "Calle Hidalgo #303, Col. Centro, C.P. 42000, Pachuca de Soto, Hidalgo.";

export type ProgramaRegistrado = {
  clave: string | null;
  nombre: string | null;
  dependencia_id: number | null;
};

export type DatosCorreoAutorizacion = {
  nombre: string;
  carrera: string;
  tipoTramite: string;
  secretaria: string;
  clavePrograma: string;
  programa: string;
  adscripcion: string;
};

function texto(valor: string, respaldo: string) {
  const visible = valor.trim() || respaldo;
  return visible
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/**
 * Usa la clave guardada en la vacante. Si falta, busca el programa
 * oficial por nombre y, cuando hay varios, por la dependencia de la
 * asignación. No usa la clave interna de la secretaría.
 */
export function resolverClavePrograma(opciones: {
  claveRegistrada: string | null;
  programa: string | null;
  dependenciaId: number | null;
  programas: ProgramaRegistrado[];
}) {
  const registrada = opciones.claveRegistrada?.trim() ?? "";
  if (registrada) return registrada;

  const nombre = opciones.programa?.trim().toLocaleLowerCase("es") ?? "";
  if (!nombre) return "";

  const coincidencias = opciones.programas.filter(
    (programa) =>
      (programa.nombre?.trim().toLocaleLowerCase("es") ?? "") === nombre &&
      Boolean(programa.clave?.trim()),
  );

  const deLaDependencia =
    opciones.dependenciaId == null
      ? []
      : coincidencias.filter(
          (programa) => programa.dependencia_id === opciones.dependenciaId,
        );

  const elegida =
    deLaDependencia.length === 1
      ? deLaDependencia[0]
      : coincidencias.length === 1
        ? coincidencias[0]
        : null;

  return elegida?.clave?.trim() ?? "";
}

export function htmlCorreoAutorizacion(datos: DatosCorreoAutorizacion) {
  const nombre = texto(datos.nombre, "");
  const carrera = texto(datos.carrera, "No especificada");
  const tipoTramite = texto(datos.tipoTramite, "No especificado");
  const secretaria = texto(datos.secretaria, "No registrada");
  const clavePrograma = texto(datos.clavePrograma, "No registrada");
  const programa = texto(datos.programa, "No registrado");
  const adscripcion = texto(datos.adscripcion, "No registrada");

  return `
        <h2>Asignación de Servicio Social / Prácticas Profesionales</h2>

        <p>Hola <strong>${nombre}</strong>:</p>

        <p>
          Te informamos que tu solicitud ha sido autorizada
          y se te ha asignado un área para realizar tu
          servicio social o prácticas profesionales.
        </p>

        <p>
          <strong>Nombre completo:</strong>
          ${texto(datos.nombre, "No especificado")}
        </p>

        <p>
          <strong>Carrera:</strong>
          ${carrera}
        </p>

        <p>
          <strong>Tipo de trámite:</strong>
          ${tipoTramite}
        </p>

        <p>
          <strong>Secretaría:</strong>
          ${secretaria}
        </p>

        <p>
          <strong>Clave del programa:</strong>
          ${clavePrograma}
        </p>

        <p>
          <strong>Programa:</strong>
          ${programa}
        </p>

        <p>
          <strong>Área de adscripción:</strong>
          ${adscripcion}
        </p>

        <p>
          Acude con tu <strong>carta de presentación</strong>
          a la siguiente ubicación para continuar con tu trámite.
        </p>

        <p>
          <strong>Ubicación:</strong><br />
          ${UBICACION_OFICIAL}
        </p>

        <div style="margin:24px 0;padding:16px;border:1px solid #621132;border-radius:8px;background:#faf7f2;font-family:Arial,Helvetica,sans-serif;">
          <p style="margin:0 0 12px;color:#621132;font-size:16px;line-height:1.4;">
            <strong>IMPORTANTE: DESCARGA DE DOCUMENTOS</strong>
          </p>
          <p style="margin:0 0 12px;color:#1f2937;font-size:15px;line-height:1.5;">
            Te solicitamos ingresar nuevamente al Sistema Integral de Seguimiento de Formación Profesional, utilizando tu cuenta de estudiante, para consultar y descargar los documentos adjuntos correspondientes a tu proceso.
          </p>
          <p style="margin:0 0 12px;color:#1f2937;font-size:15px;line-height:1.5;">
            Una vez descargados, deberás presentarlos ante la Secretaría o dependencia y el área de adscripción que te fueron asignadas, para dar continuidad a tu trámite de Servicio Social o Estadía/Prácticas Profesionales.
          </p>
          <p style="margin:0 0 16px;color:#1f2937;font-size:15px;line-height:1.5;">
            Es importante que revises los documentos y atiendas las indicaciones correspondientes para continuar con tu incorporación.
          </p>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
            <tr>
              <td align="center">
                <a href="${URL_INGRESO_ESTUDIANTE}" style="display:inline-block;max-width:100%;box-sizing:border-box;background:#621132;color:#ffffff;text-decoration:none;font-family:Arial,Helvetica,sans-serif;font-size:14px;font-weight:bold;line-height:1.3;padding:14px 18px;border-radius:8px;">
                  INGRESAR AL SISTEMA Y DESCARGAR DOCUMENTOS
                </a>
              </td>
            </tr>
          </table>
        </div>

        <p>
          Atentamente,<br />
          Recursos Humanos<br />
          Presidencia Municipal de Pachuca de Soto, Hidalgo
        </p>
      `;
}
