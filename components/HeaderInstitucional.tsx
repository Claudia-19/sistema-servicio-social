"use client";

import type { ReactNode } from "react";

type AnchoContenido = "panel" | "formulario";

type HeaderSesion = {
  variante?: "sesion";
  nombreUsuario: string;
  rol: string;
  logoutButton: ReactNode;
  ancho?: AnchoContenido;
};

type HeaderIdentidad = {
  variante: "identidad";
  nombreUsuario: string;
  rol: string;
  ancho?: AnchoContenido;
};

type HeaderLogo = {
  variante: "logo";
  ancho?: AnchoContenido;
};

type HeaderCentro = {
  variante: "centro";
};

type HeaderInstitucionalProps =
  | HeaderSesion
  | HeaderIdentidad
  | HeaderLogo
  | HeaderCentro;

const clasesAncho: Record<AnchoContenido, string> = {
  panel: "max-w-7xl",
  formulario: "max-w-5xl",
};

function claseContenedor(ancho: AnchoContenido) {
  return `mx-auto flex w-full min-h-[4.5rem] items-center justify-between gap-3 px-4 py-2.5 sm:min-h-[5.75rem] sm:gap-4 sm:px-6 sm:py-3 ${clasesAncho[ancho]}`;
}

function Logotipo() {
  return (
    <img
      src="/logo-pachuca.png"
      alt="Pachuca Capital de la Transformación"
      className="block h-14 w-auto max-w-[62vw] shrink-0 object-contain object-left sm:h-[4.5rem] sm:max-w-[18rem] lg:h-20 lg:max-w-[20rem]"
    />
  );
}

function DatosUsuario({
  nombreUsuario,
  rol,
  logoutButton,
}: {
  nombreUsuario: string;
  rol: string;
  logoutButton?: ReactNode;
}) {
  return (
    <div className="ml-auto flex min-w-0 items-center gap-3">
      <div className="min-w-0 max-w-[42vw] text-right sm:max-w-sm">
        <p className="truncate text-sm font-semibold leading-tight text-white">
          {nombreUsuario}
        </p>

        <p className="truncate text-xs leading-tight text-white/80">
          {rol}
        </p>
      </div>

      {logoutButton}
    </div>
  );
}

export default function HeaderInstitucional(props: HeaderInstitucionalProps) {
  const encabezado =
    "sticky top-0 z-40 w-full border-b border-[#621132] bg-[#621132] shadow-[inset_0_-2px_0_#B38E5D] print:hidden";

  if (props.variante === "centro" || props.variante === "logo") {
    return (
      <header className={encabezado}>
        <div className={claseContenedor(props.variante === "logo" ? props.ancho ?? "formulario" : "panel")}>
          <Logotipo />
        </div>
      </header>
    );
  }

  if (props.variante === "identidad") {
    return (
      <header className={encabezado}>
        <div className={claseContenedor(props.ancho ?? "panel")}>
          <Logotipo />
          <DatosUsuario
            nombreUsuario={props.nombreUsuario}
            rol={props.rol}
          />
        </div>
      </header>
    );
  }

  return (
    <header className={encabezado}>
      <div className={claseContenedor(props.ancho ?? "panel")}>
        <Logotipo />
        <DatosUsuario
          nombreUsuario={props.nombreUsuario}
          rol={props.rol}
          logoutButton={props.logoutButton}
        />
      </div>
    </header>
  );
}
