import assert from "node:assert/strict";
import test from "node:test";
import {
  conservarCarreraSolicitud,
  esCompatible,
  nombresCompatibles,
  vacantesCompatibles,
  type CarreraReferencia,
} from "./compatibilidad-carreras.ts";

const catalogo: CarreraReferencia[] = [
  { id: 1, nombre: "Ingeniería Financiera", familia_id: 2 },
  { id: 2, nombre: "Licenciatura en Contaduría", familia_id: 5 },
  { id: 3, nombre: "Licenciatura en Administración", familia_id: 7 },
  { id: 4, nombre: "Ingeniería Civil", familia_id: 9 },
  { id: 5, nombre: "Técnico en Contabilidad", familia_id: 8 },
  { id: 6, nombre: "Licenciatura en Derecho", familia_id: 4 },
  { id: 7, nombre: "Licenciatura en Contaduría Pública", familia_id: 5 },
];

const perfilesPrograma = [
  "Lic. en Contaduría",
  "Lic. en Administración",
  "Lic. en Derecho",
];

test("una vacante de Contaduría acepta Ingeniería Financiera", () => {
  assert.equal(
    esCompatible("Ingeniería Financiera", "Lic. en Contaduría", catalogo),
    true,
  );
  assert.equal(
    esCompatible("Ingeniería Financiera", "Licenciatura en Contaduría", catalogo),
    true,
  );
  assert.equal(
    esCompatible("Ing. En Financiera", "Licenciatura en Contaduría", catalogo),
    true,
  );
  assert.ok(
    nombresCompatibles("Lic. en Contaduría", catalogo).includes("Ingeniería Financiera"),
  );
  assert.deepEqual(perfilesPrograma, [
    "Lic. en Contaduría",
    "Lic. en Administración",
    "Lic. en Derecho",
  ]);
});

test("la solicitud conserva Ingeniería Financiera", () => {
  const carrera = "Ingeniería Financiera";
  esCompatible(carrera, "Lic. en Contaduría", catalogo);
  assert.equal(carrera, "Ingeniería Financiera");
  assert.equal(conservarCarreraSolicitud("  Ingeniería Financiera  "), "Ingeniería Financiera");
  assert.notEqual(conservarCarreraSolicitud(carrera), "Licenciatura en Contaduría");
});

test("la asignación automática considera el vínculo y descarta otras carreras", () => {
  const vacantes = [
    { id: 10, carrera: "Lic. en Contaduría", vacantes_disponibles: 1 },
    { id: 11, carrera: "Lic. en Derecho", vacantes_disponibles: 2 },
    { id: 12, carrera: "Ingeniería Civil", vacantes_disponibles: 1 },
    { id: 13, carrera: "Lic. en Contaduría", vacantes_disponibles: 0 },
    { id: 14, carrera: "Otra", carrera_otra: "Licenciatura en Contaduría", vacantes_disponibles: 1 },
  ];

  const compatibles = vacantesCompatibles("Ingeniería Financiera", vacantes, catalogo);
  assert.deepEqual(
    compatibles.map((vacante) => vacante.id),
    [10, 14],
  );
});

test("no vincula carreras ajenas ni técnico en contabilidad", () => {
  assert.equal(esCompatible("Ingeniería Financiera", "Lic. en Derecho", catalogo), false);
  assert.equal(esCompatible("Ingeniería Financiera", "Ingeniería Civil", catalogo), false);
  assert.equal(esCompatible("Ingeniería Financiera", "Técnico en Contabilidad", catalogo), false);
  assert.equal(
    esCompatible("Licenciatura en Administración", "Lic. en Contaduría", catalogo),
    false,
  );
  assert.equal(
    esCompatible("Licenciatura en Contaduría", "Técnico en Contabilidad", catalogo),
    false,
  );
  assert.equal(
    nombresCompatibles("Lic. en Contaduría", catalogo).includes("Licenciatura en Administración"),
    false,
  );
  assert.equal(
    nombresCompatibles("Lic. en Contaduría", catalogo).includes("Técnico en Contabilidad"),
    false,
  );
});

test("la misma familia sigue contando y Contaduría Pública entra al vínculo", () => {
  const mismaFamilia: CarreraReferencia[] = [
    { nombre: "Licenciatura en Contaduría", familia_id: 5 },
    { nombre: "Licenciatura en Administración", familia_id: 5 },
  ];
  assert.equal(
    esCompatible("Licenciatura en Administración", "Lic. en Contaduría", mismaFamilia),
    true,
  );
  assert.equal(
    esCompatible("Ingeniería Financiera", "Licenciatura en Contaduría Pública", catalogo),
    true,
  );
});
