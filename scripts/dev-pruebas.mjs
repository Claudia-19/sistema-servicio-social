import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const PRODUCCION = "bvgwsjldnmkdzrvecgox";
const PRUEBAS_URL = "https://hovyrjastkygzquidpsg.supabase.co";
const ARCHIVO = resolve(process.cwd(), ".env.pruebas.local");
const OBLIGATORIAS = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "SUPABASE_SECRET_KEY",
];

function detener(mensaje) {
  console.error(mensaje);
  process.exit(1);
}

function leerArchivo(ruta) {
  const variables = {};

  for (const linea of readFileSync(ruta, "utf8").split(/\r?\n/)) {
    const limpia = linea.trim();
    if (!limpia || limpia.startsWith("#")) continue;

    const separador = limpia.indexOf("=");
    if (separador === -1) continue;

    const nombre = limpia.slice(0, separador).trim();
    let valor = limpia.slice(separador + 1).trim();

    if (
      (valor.startsWith('"') && valor.endsWith('"')) ||
      (valor.startsWith("'") && valor.endsWith("'"))
    ) {
      valor = valor.slice(1, -1);
    }

    variables[nombre] = valor;
  }

  return variables;
}

if (!existsSync(ARCHIVO)) {
  detener(
    "Falta .env.pruebas.local. Completa las credenciales del proyecto de pruebas en ese archivo.",
  );
}

const archivo = leerArchivo(ARCHIVO);
const pruebas = {};

for (const nombre of OBLIGATORIAS) {
  const valor = archivo[nombre]?.trim() ?? "";

  if (!valor) {
    detener(`Falta ${nombre} en .env.pruebas.local.`);
  }

  if (valor.includes(PRODUCCION)) {
    detener(
      "Se detectó el proyecto de producción. El arranque de pruebas se detuvo.",
    );
  }

  pruebas[nombre] = valor;
}

if (pruebas.NEXT_PUBLIC_SUPABASE_URL !== PRUEBAS_URL) {
  detener("La URL no es la del proyecto de pruebas. El arranque se detuvo.");
}

const nextBin = resolve(
  process.cwd(),
  "node_modules",
  "next",
  "dist",
  "bin",
  "next",
);

if (!existsSync(nextBin)) {
  detener("No se encontró Next.js. Ejecuta npm install antes de iniciar las pruebas.");
}

console.log("Arranque de pruebas: hovyrjastkygzquidpsg");

const servidor = spawn(process.execPath, [nextBin, "dev"], {
  cwd: process.cwd(),
  stdio: "inherit",
  env: {
    ...process.env,
    ...pruebas,
  },
});

servidor.on("exit", (codigo, señal) => {
  if (señal) {
    process.kill(process.pid, señal);
    return;
  }

  process.exit(codigo ?? 1);
});
