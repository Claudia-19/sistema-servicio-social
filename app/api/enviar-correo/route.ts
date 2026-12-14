import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import {
  htmlCorreoAutorizacion,
  resolverClavePrograma,
  type ProgramaRegistrado,
} from "@/lib/correo-autorizacion";

const REMITENTE = "departamento.profesionalizacion@pachuca.gob.mx";

type SolicitudCorreo = {
  id: number;
  nombre: string | null;
  carrera: string | null;
  tipo_proceso: string | null;
  correo: string | null;
  estado: string | null;
};

type AsignacionCorreo = {
  id: number;
  estado: string | null;
  otra_vacante: string | null;
  necesidad_id: number | null;
  solicitudes: SolicitudCorreo | SolicitudCorreo[] | null;
  necesidades: NecesidadCorreo | NecesidadCorreo[] | null;
};

type DependenciaCorreo = {
  nombre: string | null;
};

type AreaCorreo = {
  nombre: string | null;
  dependencia_id: number | null;
  dependencias: DependenciaCorreo | DependenciaCorreo[] | null;
};

type NecesidadCorreo = {
  programa: string | null;
  clave_programa: string | null;
  area_asignada: string | null;
  areas: AreaCorreo | AreaCorreo[] | null;
};

function respuestaError(mensaje: string, status: number) {
  return NextResponse.json({ error: mensaje }, { status });
}

function configuracionSmtp() {
  const host = process.env.SMTP_HOST?.trim() ?? "";
  const puertoTexto = process.env.SMTP_PORT?.trim() ?? "";
  const seguroTexto = process.env.SMTP_SECURE?.trim().toLowerCase() ?? "";
  const usuario = process.env.SMTP_USER?.trim() ?? "";
  const clave = process.env.SMTP_PASS ?? "";
  const puerto = Number(puertoTexto);

  if (
    !host ||
    !Number.isInteger(puerto) ||
    puerto <= 0 ||
    (seguroTexto !== "true" && seguroTexto !== "false") ||
    !usuario ||
    !clave ||
    usuario.toLowerCase() !== REMITENTE
  ) {
    return null;
  }

  return {
    host,
    port: puerto,
    secure: puerto === 465 || seguroTexto === "true",
    auth: {
      user: usuario,
      pass: clave,
    },
  };
}

function identificador(valor: unknown) {
  if (typeof valor === "number" && Number.isInteger(valor) && valor > 0) {
    return valor;
  }

  if (typeof valor === "string" && /^\d+$/.test(valor)) {
    const numero = Number(valor);
    if (Number.isSafeInteger(numero) && numero > 0) {
      return numero;
    }
  }

  return null;
}

function primero<T>(valor: T | T[] | null | undefined) {
  if (Array.isArray(valor)) {
    return valor[0] ?? null;
  }

  return valor ?? null;
}

function texto(valor: unknown, respaldo: string) {
  const limpio = typeof valor === "string" ? valor.trim() : "";
  const visible = limpio || respaldo;

  return visible
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function nombreArea(asignacion: AsignacionCorreo, respaldo: string) {
  if (asignacion.necesidad_id == null) {
    return texto(asignacion.otra_vacante, respaldo);
  }

  const necesidad = primero(asignacion.necesidades);
  const area = primero(necesidad?.areas ?? null);

  return texto(area?.nombre, respaldo);
}

function datosAsignacionEstudiante(
  asignacion: AsignacionCorreo,
  clavePrograma: string,
) {
  const necesidad = primero(asignacion.necesidades);
  const area = primero(necesidad?.areas ?? null);
  const dependencia = primero(area?.dependencias ?? null);
  const secretaria =
    dependencia?.nombre?.trim() || area?.nombre?.trim() || "";
  const programa = necesidad?.programa?.trim() || "";
  const adscripcion =
    necesidad?.area_asignada?.trim() ||
    (asignacion.necesidad_id == null
      ? asignacion.otra_vacante?.trim() || ""
      : "");

  return {
    secretaria,
    clavePrograma,
    programa,
    adscripcion,
  };
}

async function correosAdministradoras() {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("usuarios")
    .select("id")
    .eq("rol_id", 4)
    .eq("activo", true);

  if (error || !data?.length) {
    return [];
  }

  const correos = new Set<string>();

  for (const perfil of data) {
    const { data: cuenta, error: errorCuenta } =
      await admin.auth.admin.getUserById(perfil.id);
    const correo = cuenta?.user?.email?.trim().toLowerCase() ?? "";

    if (errorCuenta || !correo) {
      continue;
    }

    correos.add(correo);
  }

  return [...correos];
}

async function enviar(destinatarios: string[], subject: string, html: string) {
  const smtp = configuracionSmtp();

  if (!smtp || destinatarios.length === 0) {
    throw new Error("No fue posible preparar el envío.");
  }

  const transporte = nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.secure,
    auth: smtp.auth,
  });

  await transporte.sendMail({
    from: REMITENTE,
    to: destinatarios,
    subject,
    html,
  });
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: errorSesion,
    } = await supabase.auth.getUser();

    if (errorSesion || !user) {
      return respuestaError("Debes iniciar sesión.", 401);
    }

    const { data: perfil, error: errorPerfil } = await supabase
      .from("usuarios")
      .select("rol_id, activo")
      .eq("id", user.id)
      .maybeSingle();

    if (errorPerfil || !perfil || perfil.activo !== true) {
      return respuestaError(
        "No tienes autorización para enviar esta notificación.",
        403,
      );
    }

    const cuerpo = await request.json().catch(() => null);
    if (!cuerpo || typeof cuerpo !== "object" || Array.isArray(cuerpo)) {
      return respuestaError("La solicitud no es válida.", 400);
    }

    const datos = cuerpo as Record<string, unknown>;
    const tipo = datos.tipo;
    const asignacionId = identificador(datos.asignacionId);

    if (!asignacionId) {
      return respuestaError("La solicitud no es válida.", 400);
    }

    const esPropuesta = tipo === "propuesta" && perfil.rol_id === 2;
    const esAutorizacion = tipo === "autorizacion" && perfil.rol_id === 4;

    if (!esPropuesta && !esAutorizacion) {
      return respuestaError(
        "No tienes autorización para enviar esta notificación.",
        403,
      );
    }

    const { data: asignacion, error: errorAsignacion } = await supabase
      .from("asignaciones")
      .select(`
        id,
        estado,
        otra_vacante,
        necesidad_id,
        solicitudes (
          id,
          nombre,
          carrera,
          tipo_proceso,
          correo,
          estado
        ),
        necesidades (
          programa,
          clave_programa,
          area_asignada,
          areas (
            nombre,
            dependencia_id,
            dependencias (
              nombre
            )
          )
        )
      `)
      .eq("id", asignacionId)
      .maybeSingle();

    if (errorAsignacion || !asignacion) {
      return respuestaError(
        "No fue posible validar la operación.",
        403,
      );
    }

    const registro = asignacion as unknown as AsignacionCorreo;
    const solicitud = primero(registro.solicitudes);

    if (!solicitud) {
      return respuestaError(
        "No fue posible validar la operación.",
        403,
      );
    }

    if (esPropuesta) {
      if (registro.estado !== "Pendiente" || solicitud.estado !== "Aceptada") {
        return respuestaError(
          "La propuesta no está pendiente de revisión.",
          409,
        );
      }

      const destinatarias = await correosAdministradoras();

      if (destinatarias.length === 0) {
        return respuestaError(
          "No fue posible enviar el aviso a la Administradora.",
          500,
        );
      }

      const area = nombreArea(registro, "Área no especificada");

      await enviar(
        destinatarias,
        "Nueva propuesta de asignación pendiente",
        `
          <h2>Nueva propuesta de asignación</h2>

          <p>
            Se ha generado una nueva propuesta de asignación
            para revisión y autorización.
          </p>

          <p>
            <strong>Estudiante:</strong> ${texto(solicitud.nombre, "No especificado")}
          </p>

          <p>
            <strong>Carrera:</strong> ${texto(solicitud.carrera, "No especificada")}
          </p>

          <p>
            <strong>Tipo de presentación:</strong>
            ${texto(solicitud.tipo_proceso, "No especificado")}
          </p>

          <p>
            <strong>Área propuesta:</strong>
            ${area}
          </p>

          <p>
            Ingresa al sistema para consultar la propuesta
            y realizar la autorización correspondiente.
          </p>

          <p>
            Atentamente,<br />
            Sistema de Control de Prestadores<br />
            Recursos Humanos<br />
            Presidencia Municipal de Pachuca de Soto, Hidalgo
          </p>
        `,
      );

      return NextResponse.json({ success: true });
    }

    if (registro.estado !== "Autorizada") {
      return respuestaError(
        "La asignación todavía no está autorizada.",
        409,
      );
    }

    const correoEstudiante = solicitud.correo?.trim() ?? "";

    if (!correoEstudiante) {
      return respuestaError(
        "La asignación fue autorizada, pero no se pudo enviar el correo.",
        500,
      );
    }

    const necesidad = primero(registro.necesidades);
    const area = primero(necesidad?.areas ?? null);
    const nombrePrograma = necesidad?.programa?.trim() ?? "";
    let programasOficiales: ProgramaRegistrado[] = [];

    if (!necesidad?.clave_programa?.trim() && nombrePrograma) {
      let consulta = supabase
        .from("programas_servicio")
        .select("clave, nombre, dependencia_id")
        .eq("nombre", nombrePrograma);

      if (area?.dependencia_id) {
        consulta = consulta.eq("dependencia_id", area.dependencia_id);
      }

      const { data: programas } = await consulta;
      programasOficiales = (programas ?? []) as ProgramaRegistrado[];
    }

    const clavePrograma = resolverClavePrograma({
      claveRegistrada: necesidad?.clave_programa ?? null,
      programa: nombrePrograma,
      dependenciaId: area?.dependencia_id ?? null,
      programas: programasOficiales,
    });
    const ubicacion = datosAsignacionEstudiante(registro, clavePrograma);

    await enviar(
      [correoEstudiante],
      "Asignación de Servicio Social / Prácticas Profesionales",
      htmlCorreoAutorizacion({
        nombre: solicitud.nombre?.trim() ?? "",
        carrera: solicitud.carrera?.trim() ?? "",
        tipoTramite: solicitud.tipo_proceso?.trim() ?? "",
        secretaria: ubicacion.secretaria,
        clavePrograma: ubicacion.clavePrograma,
        programa: ubicacion.programa,
        adscripcion: ubicacion.adscripcion,
      }),
    );

    return NextResponse.json({ success: true });
  } catch {
    console.error("No fue posible enviar el correo institucional.");
    return respuestaError("No fue posible enviar el correo.", 500);
  }
}
