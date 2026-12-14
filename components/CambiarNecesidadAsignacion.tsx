"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import {
  esCompatible,
  nombrePerfilVacante,
  type CarreraReferencia,
} from "@/lib/compatibilidad-carreras";

type Necesidad = {
  id: number;
  carrera: string | null;
  carrera_otra?: string | null;
  nivel_academico: string | null;
  perfil_requerido: string | null;
  horario: string | null;
  jefe_inmediato: string | null;
  vacantes_disponibles: number | null;
  estado: string | null;
  areas:
    | {
        nombre: string;
      }
    | {
        nombre: string;
      }[]
    | null;
};

interface Props {
  asignacionId: number;
  necesidadActualId: number | null;
  otraVacanteActual: string | null;
  carreraAlumno: string;
}

async function cambiarPropuestaSinVacante(
  supabase: ReturnType<typeof createClient>,
  asignacionId: number,
  nuevaNecesidadId: number,
  otraVacanteActual: string | null
) {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return "Tu sesión ha expirado.";
  }

  const { data: propuesta, error: errorPropuesta } = await supabase
    .from("asignaciones")
    .select("id, estado, necesidad_id")
    .eq("id", asignacionId)
    .maybeSingle();

  if (errorPropuesta || !propuesta || propuesta.estado !== "Pendiente") {
    return "La propuesta no existe o ya fue procesada";
  }

  if (propuesta.necesidad_id != null) {
    return "La vacante de la propuesta cambió. Actualiza la página e inténtalo de nuevo.";
  }

  const { data: vacante, error: errorVacante } = await supabase
    .from("necesidades")
    .select("id, estado, vacantes_disponibles")
    .eq("id", nuevaNecesidadId)
    .maybeSingle();

  if (
    errorVacante ||
    !vacante ||
    vacante.estado !== "Disponible" ||
    (vacante.vacantes_disponibles ?? 0) <= 0
  ) {
    return "La nueva vacante no existe";
  }

  const { data: actualizada, error: errorCambio } = await supabase
    .from("asignaciones")
    .update({
      necesidad_id: nuevaNecesidadId,
      otra_vacante: null,
    })
    .eq("id", asignacionId)
    .eq("estado", "Pendiente")
    .is("necesidad_id", null)
    .select("id, estado");

  if (errorCambio || !actualizada || actualizada.length === 0) {
    return "La propuesta no existe o ya fue procesada";
  }

  if (actualizada[0].estado !== "Pendiente") {
    await supabase
      .from("asignaciones")
      .update({
        necesidad_id: null,
        otra_vacante: otraVacanteActual,
      })
      .eq("id", asignacionId)
      .eq("estado", "Pendiente");

    return "La propuesta no existe o ya fue procesada";
  }

  const { error: errorHistorial } = await supabase
    .from("historial_cambios_asignacion")
    .insert({
      asignacion_id: asignacionId,
      necesidad_anterior_id: null,
      necesidad_nueva_id: nuevaNecesidadId,
      cambiado_por: user.id,
      fecha_cambio: new Date().toISOString(),
    });

  if (errorHistorial) {
    await supabase
      .from("asignaciones")
      .update({
        necesidad_id: null,
        otra_vacante: otraVacanteActual,
      })
      .eq("id", asignacionId)
      .eq("estado", "Pendiente");

    return "No fue posible registrar el cambio en el historial. La vacante no se modificó.";
  }

  return "";
}

export default function CambiarNecesidadAsignacion({
  asignacionId,
  necesidadActualId,
  otraVacanteActual,
  carreraAlumno,
}: Props) {
  const supabase = createClient();
  const router = useRouter();

  const [necesidades, setNecesidades] = useState<Necesidad[]>([]);
  const [necesidadSeleccionada, setNecesidadSeleccionada] =
    useState<string>("");
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const cargarNecesidades = async () => {
      setCargando(true);
      setError("");

      const [{ data, error }, catalogo] = await Promise.all([
        supabase
          .from("necesidades")
          .select(`
          id,
          carrera,
          carrera_otra,
          nivel_academico,
          perfil_requerido,
          horario,
          jefe_inmediato,
          vacantes_disponibles,
          estado,
          areas (
            nombre
          )
        `)
          .eq("estado", "Disponible")
          .gt("vacantes_disponibles", 0)
          .order("id", { ascending: true }),
        supabase
          .from("carreras")
          .select("nombre, familia_id")
          .eq("activo", true),
      ]);

      if (error || catalogo.error) {
        setError("No fue posible consultar las vacantes disponibles.");
        setNecesidades([]);
      } else {
        const referencia = (catalogo.data ?? []) as CarreraReferencia[];
        const disponibles = ((data ?? []) as Necesidad[]).filter((necesidad) => {
          if (necesidad.id === necesidadActualId) return true;
          return (
            esCompatible(
              carreraAlumno,
              nombrePerfilVacante({
                carrera: necesidad.carrera ?? "",
                carrera_otra: necesidad.carrera_otra,
              }),
              referencia,
            ) === true
          );
        });
        setNecesidades(disponibles);
      }

      setCargando(false);
    };

    cargarNecesidades();
  }, [carreraAlumno, necesidadActualId]);

  const cambiarNecesidad = async () => {
    if (!necesidadSeleccionada) {
      setError("Selecciona una vacante.");
      return;
    }

    const nuevaNecesidadId = Number(necesidadSeleccionada);

    if (nuevaNecesidadId === necesidadActualId) {
      setError("La vacante seleccionada ya es la propuesta actual.");
      return;
    }

    setGuardando(true);
    setError("");
    setMensaje("");

    if (necesidadActualId != null) {
      const { error } = await supabase.rpc("cambiar_necesidad_asignacion", {
        p_asignacion_id: asignacionId,
        p_necesidad_nueva_id: nuevaNecesidadId,
      });

      if (error) {
        setError(error.message);
        setGuardando(false);
        return;
      }
    } else {
      const cambioDirecto = await cambiarPropuestaSinVacante(
        supabase,
        asignacionId,
        nuevaNecesidadId,
        otraVacanteActual
      );

      if (cambioDirecto) {
        setError(cambioDirecto);
        setGuardando(false);
        return;
      }
    }

    setMensaje("La vacante fue cambiada correctamente.");

    setGuardando(false);
    setNecesidadSeleccionada("");

    router.refresh();
  };

  return (
    <div className="mt-6 rounded-xl border border-[#D4C29C] bg-[#D4C29C]/10 p-5">
      <div className="mb-4">
        <h5 className="text-sm font-semibold text-[#621132]">
          Cambiar vacante propuesta
        </h5>

        <p className="mt-1 text-xs text-gray-600">
          Puedes cambiar la vacante antes de autorizar la asignación.
          El cambio quedará registrado en el historial y no descontará
          ninguna vacante hasta la autorización definitiva.
        </p>
      </div>

      {cargando ? (
        <p className="text-sm text-gray-500">
          Consultando vacantes disponibles...
        </p>
      ) : (
        <div className="space-y-3">
          <select
            value={necesidadSeleccionada}
            onChange={(e) => setNecesidadSeleccionada(e.target.value)}
            disabled={guardando}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 outline-none focus:border-[#621132] focus:ring-1 focus:ring-[#621132]"
          >
            <option value="">Seleccionar otra vacante...</option>

            {necesidades.map((necesidad) => {
              const area = Array.isArray(necesidad.areas)
                ? necesidad.areas[0]
                : necesidad.areas;

              const esActual = necesidad.id === necesidadActualId;

              return (
                <option
                  key={necesidad.id}
                  value={necesidad.id}
                  disabled={esActual}
                >
                  {area?.nombre ?? "Sin área"} —{" "}
                  {necesidad.carrera ?? "Sin carrera"} —{" "}
                  {necesidad.nivel_academico ?? "Sin nivel"} —{" "}
                  {necesidad.vacantes_disponibles ?? 0} vacante(s)
                  {esActual ? " (actual)" : ""}
                </option>
              );
            })}
          </select>

          <button
            type="button"
            onClick={cambiarNecesidad}
            disabled={guardando || !necesidadSeleccionada}
            className="rounded-lg bg-[#621132] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#9D2449] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {guardando ? "Guardando..." : "Cambiar vacante"}
          </button>

          {mensaje && (
            <p className="text-sm font-medium text-green-700">
              {mensaje}
            </p>
          )}

          {error && (
            <p className="text-sm font-medium text-red-600">
              {error}
            </p>
          )}

          {!error && necesidades.length === 0 && (
            <p className="text-sm text-gray-500">
              No hay otras vacantes disponibles para seleccionar.
            </p>
          )}
        </div>
      )}
    </div>
  );
}