import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import BotonImprimirCarta from "./BotonImprimirCarta";
import {
  areaDeAsignacionDefinitiva,
  etiquetaNivelAcademico,
  etiquetaTramite,
  nivelUnico,
  nombreCompletoCarta,
  textoLimpio,
} from "@/lib/carta-confidencialidad";

export const instant = false;

function Dato({ valor }: { valor: string }) {
  if (!valor) {
    return (
      <span className="inline-block min-w-28 border-b border-black align-baseline" />
    );
  }

  return <strong>{valor}</strong>;
}

export default async function CartaConfidencialidadPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: solicitud } = await supabase
    .from("solicitudes")
    .select(`
      id,
      nombre,
      nombres,
      apellido_paterno,
      apellido_materno,
      institucion_educativa,
      tipo_proceso,
      carrera,
      carrera_id
    `)
    .eq("usuario_id", user.id)
    .order("id", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!solicitud) {
    redirect("/alumno");
  }

  const { data: asignacion } = await supabase
    .from("asignaciones")
    .select("id, necesidad_id, estado, fecha_autorizacion")
    .eq("solicitud_id", solicitud.id)
    .eq("estado", "Autorizada")
    .order("fecha_autorizacion", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!asignacion) {
    redirect("/alumno");
  }

  let nivelVacante = "";
  let areaTrabajo = "";
  let secretaria = "";

  if (asignacion.necesidad_id) {
    const { data: necesidad } = await supabase
      .from("necesidades")
      .select("nivel_academico, area_id, area_asignada")
      .eq("id", asignacion.necesidad_id)
      .maybeSingle();

    nivelVacante = etiquetaNivelAcademico(necesidad?.nivel_academico);
    areaTrabajo = textoLimpio(necesidad?.area_asignada);

    if (necesidad?.area_id) {
      const { data: area } = await supabase
        .from("areas")
        .select("nombre")
        .eq("id", necesidad.area_id)
        .maybeSingle();

      secretaria = textoLimpio(area?.nombre);
    }
  }

  let nivelAcademico = "";

  if (solicitud.carrera_id) {
    const { data: carrera } = await supabase
      .from("carreras")
      .select("nivel_academico")
      .eq("id", solicitud.carrera_id)
      .maybeSingle();

    nivelAcademico = etiquetaNivelAcademico(carrera?.nivel_academico);
  }

  if (!nivelAcademico && textoLimpio(solicitud.carrera)) {
    const { data: coincidencias } = await supabase
      .from("carreras")
      .select("nombre, nivel_academico")
      .ilike("nombre", textoLimpio(solicitud.carrera));

    const objetivo = textoLimpio(solicitud.carrera)
      .toLocaleLowerCase("es")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");

    nivelAcademico = nivelUnico(
      (coincidencias ?? []).filter((carrera) => {
        const nombre = textoLimpio(carrera.nombre)
          .toLocaleLowerCase("es")
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "");
        return nombre === objetivo;
      }),
    );
  }

  if (!nivelAcademico) {
    nivelAcademico = nivelVacante;
  }

  let areaRespaldo = "";
  if (!areaTrabajo && !secretaria) {
    const { data: areaAsignada } = await supabase.rpc("obtener_area_asignada");
    if (typeof areaAsignada === "string") {
      areaRespaldo = areaAsignada;
    }
  }

  const nombreCompleto = nombreCompletoCarta(solicitud);
  const institucion = textoLimpio(solicitud.institucion_educativa);
  const tipoProceso = etiquetaTramite(solicitud.tipo_proceso);
  const nombreArea = areaDeAsignacionDefinitiva({
    areaTrabajo,
    secretaria,
    areaRespaldo,
  });

  return (
    <>
      <main className="min-h-screen bg-[#e6e6e6] py-8 print:min-h-0 print:bg-white print:py-0">
        <article className="carta-hoja relative mx-auto flex h-[11in] w-[8.5in] flex-col overflow-hidden bg-white px-[0.68in] pb-[0.48in] pt-[0.42in] text-[12.5px] leading-[1.48] text-black shadow-lg print:mx-0 print:shadow-none">
          <img
            src="/logo-pachuca-vino.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute bottom-[0.2in] right-[0.22in] z-0 w-[2.15in] select-none opacity-[0.07]"
          />

          <header className="relative z-10">
            <div className="flex items-center justify-center gap-4">
              <img
                src="/logo-pachuca-vino.png"
                alt="Pachuca, Capital de la Transformación 2024-2027"
                className="h-[0.86in] w-auto max-w-[2.7in] object-contain"
              />
              <div className="h-[0.62in] w-px shrink-0 bg-[#621132]" aria-hidden="true" />
              <div className="text-[#621132]">
                <p className="text-[15px] font-bold leading-none tracking-[0.13em]">
                  ADMINISTRACIÓN
                </p>
                <p className="mt-1.5 text-[11px] font-medium leading-tight">
                  Secretaría de Administración
                </p>
              </div>
            </div>

            <div className="mt-3 text-center">
              <p className="text-[13px] font-bold leading-tight tracking-wide">
                DEPARTAMENTO DE PROFESIONALIZACIÓN
              </p>
              <p className="mt-1 text-[14px] font-bold leading-tight tracking-wide">
                CARTA DE CONFIDENCIALIDAD
              </p>
            </div>
          </header>

          <section className="relative z-10 mt-5">
            <p className="text-justify">
              Por medio de la presente, el(la) que suscribe C.{" "}
              <Dato valor={nombreCompleto} />, en mi calidad de estudiante de{" "}
              <Dato valor={nivelAcademico} /> en <Dato valor={institucion} />,
              realizando trámite de <Dato valor={tipoProceso} /> en la
              Presidencia Municipal de Pachuca de Soto Hidalgo, en el área de{" "}
              <Dato valor={nombreArea} />, y con fundamento en la{" "}
              <strong>
                Ley Federal de Protección de Datos Personales en Posesión de
                los Particulares (LFPDPPP), artículos 2 fracción XVII, 6, 20 y
                demás disposiciones aplicables,
              </strong>{" "}
              me comprometo a:
            </p>

            <ol className="mt-4 space-y-2.5">
              <li className="flex gap-2">
                <span className="w-4 shrink-0 font-bold">1.</span>
                <p className="text-justify">
                  <strong>
                    Observar los principios de protección de datos personales,
                  </strong>{" "}
                  incluyendo licitud, consentimiento, información, calidad,
                  finalidad, lealtad, proporcionalidad y responsabilidad.
                </p>
              </li>
              <li className="flex gap-2">
                <span className="w-4 shrink-0 font-bold">2.</span>
                <p className="text-justify">
                  <strong>Guardar confidencialidad</strong> de toda información
                  de terceros a la que tenga acceso durante mi{" "}
                  <Dato valor={tipoProceso} />, y no divulgarla, transferirla
                  ni usarla para fines distintos a los autorizados por la
                  institución.
                </p>
              </li>
              <li className="flex gap-2">
                <span className="w-4 shrink-0 font-bold">3.</span>
                <p className="text-justify">
                  <strong>Aplicar medidas de seguridad</strong> para proteger la
                  información, evitando su pérdida, acceso no autorizado o uso
                  indebido.
                </p>
              </li>
            </ol>

            <p className="mt-4 text-justify">
              Declaro conocer que el{" "}
              <strong>
                incumplimiento de lo antes descrito de confidencialidad
              </strong>{" "}
              podrá derivar en <strong>sanciones administrativas,</strong>{" "}
              además de las consecuencias legales que establezca la Ley Federal
              De Protección De Datos Personales En Posesión De Los Particulares,
              Capítulo II, Artículo 6.
            </p>
          </section>

          <section className="relative z-10 mt-auto pt-6 text-center">
            <div className="mx-auto w-[4.4in] border-b border-dashed border-black" />
            <p className="mt-2 text-[12.5px]">
              Nombre, fecha y firma del estudiante
            </p>
            <div className="mt-8 text-right text-[9px] leading-[1.35]">
              <p>Calle Hidalgo #303</p>
              <p>Colonia Centro C.P. 42000;</p>
              <p>Pachuca de Soto; Hgo.</p>
            </div>
          </section>
        </article>
      </main>

      <div className="fixed bottom-6 right-6 print:hidden">
        <div className="flex gap-3">
          <a
            href="/alumno"
            className="rounded-lg border border-gray-300 bg-white px-5 py-3 text-sm font-medium text-gray-700 shadow-lg transition hover:bg-gray-50"
          >
            Regresar
          </a>
          <BotonImprimirCarta />
        </div>
      </div>

      <style>{`
        @page {
          size: letter;
          margin: 0;
        }

        @media print {
          html,
          body {
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
          }

          .carta-hoja {
            width: 8.5in;
            height: 11in;
            max-height: 11in;
            margin: 0;
            box-shadow: none;
            break-after: avoid;
            page-break-after: avoid;
          }

          * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
      `}</style>
    </>
  );
}
