import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import Link from "next/link";
import HeaderInstitucional from "@/components/HeaderInstitucional";
import LogoutButton from "@/components/LogoutButton";
import { consultarProgramas } from "@/lib/programas";

export const instant = false;

export default async function ProgramasAdministradoraPage() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: usuario } = await supabase
    .from("usuarios")
    .select("rol_id")
    .eq("id", user.id)
    .single();

  if (!usuario || usuario.rol_id !== 4) {
    redirect("/dashboard");
  }

  const { programas, error } = await consultarProgramas(supabase);
  const dependencias = new Set(
    programas.map((programa) => programa.dependencia_id).filter((id) => id != null),
  );
  const perfiles = programas.reduce(
    (total, programa) => total + programa.perfiles.length,
    0,
  );

  return (
    <main className="min-h-screen bg-gray-50">
      <HeaderInstitucional
        variante="sesion"
        ancho="panel"
        nombreUsuario="Administrador/a"
        rol="Administración"
        logoutButton={<LogoutButton />}
      />

      <section className="mx-auto max-w-7xl px-6 py-10">
        <Link href="/administradora" className="text-sm text-gray-500 hover:text-[#621132]">
          ← Regresar al panel
        </Link>

        <div className="mt-6 mb-8">
          <p className="text-sm font-semibold uppercase tracking-wider text-[#9D2449]">
            Administración
          </p>
          <h2 className="mt-2 text-3xl font-bold text-[#621132]">
            Programas oficiales
          </h2>
          <p className="mt-2 text-gray-600">
            Catálogo de secretarías, institutos, claves y perfiles profesionales.
          </p>
        </div>

        <div className="mb-8 grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-[#D4C29C] bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">Dependencias con programa</p>
            <p className="mt-2 text-3xl font-bold text-[#621132]">{dependencias.size}</p>
          </div>
          <div className="rounded-xl border border-[#D4C29C] bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">Programas</p>
            <p className="mt-2 text-3xl font-bold text-[#621132]">{programas.length}</p>
          </div>
          <div className="rounded-xl border border-[#D4C29C] bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">Perfiles profesionales</p>
            <p className="mt-2 text-3xl font-bold text-[#621132]">{perfiles}</p>
          </div>
        </div>

        <div className="rounded-xl border border-[#D4C29C] bg-white shadow-sm">
          {error ? (
            <div className="p-6">
              <p className="text-sm font-medium text-red-700">
                No fue posible consultar el catálogo.
              </p>
              <p className="mt-2 text-xs text-red-600">{error.message}</p>
            </div>
          ) : programas.length > 0 ? (
            <div className="divide-y divide-[#D4C29C]">
              {programas.map((programa) => (
                <article key={programa.id} className="p-6">
                  <p className="text-sm font-semibold uppercase tracking-wider text-[#9D2449]">
                    {programa.nombre_documento}
                  </p>
                  <h3 className="mt-2 text-lg font-semibold text-[#621132]">
                    {programa.nombre}
                  </h3>
                  <p className="mt-2 text-sm text-gray-600">
                    <span className="font-medium">Clave:</span> {programa.clave}
                  </p>
                  {programa.dependencia_nombre && (
                    <p className="mt-1 text-sm text-gray-600">
                      <span className="font-medium">Dependencia:</span>{" "}
                      {programa.dependencia_nombre}
                    </p>
                  )}
                  <div className="mt-3 flex flex-wrap gap-2">
                    {programa.perfiles.map((perfil) => (
                      <span
                        key={perfil}
                        className="rounded-full bg-[#D4C29C]/40 px-3 py-1 text-xs font-medium text-[#621132]"
                      >
                        {perfil}
                      </span>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="p-10 text-center text-gray-600">
              Todavía no hay programas oficiales registrados.
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
