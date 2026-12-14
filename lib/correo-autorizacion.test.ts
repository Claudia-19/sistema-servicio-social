import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import {
  URL_INGRESO_ESTUDIANTE,
  htmlCorreoAutorizacion,
  resolverClavePrograma,
} from "./correo-autorizacion.ts";

const clavePrograma = "14P15-3B026D091F046-SSA";
const otroPrograma = "14P16-3D007F010-SSA";

const html = htmlCorreoAutorizacion({
  nombre: "Ana López",
  carrera: "Ingeniería Financiera",
  tipoTramite: "Prácticas Profesionales",
  secretaria: "Secretaría de Administración",
  clavePrograma,
  programa: "La Administración al Interior del Gobierno Municipal",
  adscripcion: "Dirección de Profesionalización",
});

test("conserva los datos originales y corrige la clave del programa", () => {
  const esperados = [
    "Asignación de Servicio Social / Prácticas Profesionales",
    "Hola <strong>Ana López</strong>:",
    "tu solicitud ha sido autorizada",
    "<strong>Nombre completo:</strong>",
    "Ana López",
    "<strong>Carrera:</strong>",
    "Ingeniería Financiera",
    "<strong>Tipo de trámite:</strong>",
    "Prácticas Profesionales",
    "<strong>Secretaría:</strong>",
    "Secretaría de Administración",
    "<strong>Clave del programa:</strong>",
    clavePrograma,
    "<strong>Programa:</strong>",
    "La Administración al Interior del Gobierno Municipal",
    "<strong>Área de adscripción:</strong>",
    "Dirección de Profesionalización",
    "carta de presentación",
    "Calle Hidalgo #303, Col. Centro, C.P. 42000, Pachuca de Soto, Hidalgo.",
    "Recursos Humanos",
    "Presidencia Municipal de Pachuca de Soto, Hidalgo",
  ];

  for (const fragmento of esperados) {
    assert.ok(html.includes(fragmento), fragmento);
  }

  assert.equal(html.includes("Clave de la Secretaría"), false);
  assert.equal(html.includes("SEC_ADMIN"), false);
});

test("agrega el aviso de descarga y el acceso al inicio de sesión", () => {
  assert.ok(html.includes("IMPORTANTE: DESCARGA DE DOCUMENTOS"));
  assert.ok(
    html.includes(
      "Te solicitamos ingresar nuevamente al Sistema Integral de Seguimiento de Formación Profesional, utilizando tu cuenta de estudiante, para consultar y descargar los documentos adjuntos correspondientes a tu proceso.",
    ),
  );
  assert.ok(
    html.includes(
      "Una vez descargados, deberás presentarlos ante la Secretaría o dependencia y el área de adscripción que te fueron asignadas, para dar continuidad a tu trámite de Servicio Social o Estadía/Prácticas Profesionales.",
    ),
  );
  assert.ok(
    html.includes(
      "Es importante que revises los documentos y atiendas las indicaciones correspondientes para continuar con tu incorporación.",
    ),
  );
  assert.ok(html.includes("INGRESAR AL SISTEMA Y DESCARGAR DOCUMENTOS"));
  assert.ok(html.includes(`href="${URL_INGRESO_ESTUDIANTE}"`));
  assert.equal(
    URL_INGRESO_ESTUDIANTE,
    "https://serviciosocial.pachuca.gob.mx/login",
  );
});

test("la clave sale de la vacante o del catálogo, no de la secretaría", () => {
  const catalogo = [
    {
      clave: clavePrograma,
      nombre: "La Administración al Interior del Gobierno Municipal",
      dependencia_id: 2,
    },
    {
      clave: otroPrograma,
      nombre: "Fortalecimiento a la Tesorería Municipal",
      dependencia_id: 3,
    },
    {
      clave: "14P16-3D019F024-SSA",
      nombre: "Fortalecimiento de la Política Interna de Pachuca",
      dependencia_id: 1,
    },
  ];

  assert.equal(
    resolverClavePrograma({
      claveRegistrada: clavePrograma,
      programa: "La Administración al Interior del Gobierno Municipal",
      dependenciaId: 2,
      programas: catalogo,
    }),
    clavePrograma,
  );

  assert.equal(
    resolverClavePrograma({
      claveRegistrada: null,
      programa: "Fortalecimiento a la Tesorería Municipal",
      dependenciaId: 3,
      programas: catalogo,
    }),
    otroPrograma,
  );

  assert.equal(
    resolverClavePrograma({
      claveRegistrada: "  ",
      programa: "Programa sin catálogo",
      dependenciaId: 2,
      programas: catalogo,
    }),
    "",
  );
});

test("el aviso a la administradora no usa la plantilla del estudiante", () => {
  const ruta = readFileSync(
    new URL("../app/api/enviar-correo/route.ts", import.meta.url),
    "utf8",
  );
  const inicio = ruta.indexOf("Nueva propuesta de asignación pendiente");
  const fin = ruta.indexOf("return NextResponse.json({ success: true });", inicio);
  const propuesta = ruta.slice(inicio, fin);

  assert.ok(inicio > 0);
  assert.ok(fin > inicio);
  assert.equal(propuesta.includes("htmlCorreoAutorizacion"), false);
  assert.equal(propuesta.includes("Clave del programa"), false);
  assert.equal(ruta.includes("Clave de la Secretaría"), false);
  assert.equal(ruta.includes("SEC_ADMIN"), false);
  assert.ok(ruta.includes("htmlCorreoAutorizacion({"));
});

test("servicio social usa los mismos campos con sus propios datos", () => {
  const social = htmlCorreoAutorizacion({
    nombre: "Luis Pérez",
    carrera: "Licenciatura en Derecho",
    tipoTramite: "Servicio Social",
    secretaria: "Tesorería Municipal",
    clavePrograma: otroPrograma,
    programa: "Fortalecimiento a la Tesorería Municipal",
    adscripcion: "Ingresos",
  });

  assert.ok(social.includes("Servicio Social"));
  assert.ok(social.includes(otroPrograma));
  assert.ok(social.includes("Tesorería Municipal"));
  assert.ok(social.includes("Ingresos"));
  assert.equal(social.includes("SEC_ADMIN"), false);
  assert.equal(social.includes(clavePrograma), false);
});
