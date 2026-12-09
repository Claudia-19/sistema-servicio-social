import assert from "node:assert/strict";
import {
  debiaRegistrarHoras,
  mesEnRevision,
  periodosObligatorios,
  ultimoMesRevisable,
} from "../lib/alertas-captura.ts";
import { diaCalendarioMexico, mesAnterior, partesMexico } from "../lib/fechas.ts";
import { resumenHoras, validarTerminacion } from "../lib/horas.ts";

const alumnoA = resumenHoras(600, [
  { id: 1, anio: 2026, mes: 1, horas: 200 },
  { id: 2, anio: 2026, mes: 2, horas: 250 },
]);
assert.equal(alumnoA.acumuladas, 450);
assert.equal(alumnoA.pendientes, 150);
assert.equal(alumnoA.porcentaje, 75);
assert.equal(alumnoA.completadas, false);

const alumnoB = resumenHoras(100, [{ id: 1, anio: 2026, mes: 3, horas: 65 }]);
assert.equal(alumnoB.pendientes, 35);
assert.equal(alumnoB.porcentaje, 65);

const alumnoC = resumenHoras(480, [{ id: 1, anio: 2026, mes: 4, horas: 480 }]);
assert.equal(alumnoC.pendientes, 0);
assert.equal(alumnoC.porcentaje, 100);
assert.equal(alumnoC.completadas, true);

const excedente = resumenHoras(480, [{ id: 1, anio: 2026, mes: 4, horas: 500 }]);
assert.equal(excedente.pendientes, 0);
assert.ok(excedente.porcentaje !== null && excedente.porcentaje > 100);
assert.equal(excedente.completadas, true);

const duplicado = resumenHoras(100, [
  { id: 1, anio: 2026, mes: 5, horas: 40 },
  { id: 8, anio: 2026, mes: 5, horas: 55 },
]);
assert.equal(duplicado.acumuladas, 55);

const sinDato = resumenHoras(null, [{ id: 1, anio: 2026, mes: 1, horas: 10 }]);
assert.equal(sinDato.faltaInformacion, true);
assert.equal(sinDato.requeridas, null);
assert.equal(sinDato.pendientes, null);
assert.equal(sinDato.porcentaje, null);
assert.equal(resumenHoras(0, []).faltaInformacion, true);
assert.equal(resumenHoras(-5, []).faltaInformacion, true);
assert.equal(resumenHoras("abc", []).faltaInformacion, true);

assert.deepEqual(mesEnRevision({ anio: 2026, mes: 12, dia: 15 }), {
  anio: 2026,
  mes: 11,
});
assert.deepEqual(mesEnRevision({ anio: 2026, mes: 1, dia: 15 }), {
  anio: 2025,
  mes: 12,
});
assert.deepEqual(mesEnRevision({ anio: 2026, mes: 2, dia: 15 }), {
  anio: 2026,
  mes: 1,
});
assert.equal(mesEnRevision({ anio: 2026, mes: 12, dia: 14 }), null);
assert.deepEqual(ultimoMesRevisable({ anio: 2026, mes: 12, dia: 15 }), {
  anio: 2026,
  mes: 11,
});
assert.deepEqual(ultimoMesRevisable({ anio: 2026, mes: 12, dia: 14 }), {
  anio: 2026,
  mes: 10,
});
assert.deepEqual(ultimoMesRevisable({ anio: 2026, mes: 1, dia: 10 }), {
  anio: 2025,
  mes: 11,
});

assert.deepEqual(
  periodosObligatorios({
    hoy: { anio: 2026, mes: 12, dia: 10 },
    estadoPrestacion: "Activa",
    fechaActivacion: "2026-11-20T18:00:00.000Z",
    fechaTermino: null,
    fechaBaja: null,
  }),
  [],
);
assert.deepEqual(
  periodosObligatorios({
    hoy: { anio: 2026, mes: 12, dia: 16 },
    estadoPrestacion: "Activa",
    fechaActivacion: "2026-10-02T18:00:00.000Z",
    fechaTermino: null,
    fechaBaja: null,
  }),
  [
    { anio: 2026, mes: 10 },
    { anio: 2026, mes: 11 },
  ],
);
assert.deepEqual(
  periodosObligatorios({
    hoy: { anio: 2026, mes: 12, dia: 16 },
    estadoPrestacion: "Finalizada",
    fechaActivacion: "2026-09-01T18:00:00.000Z",
    fechaTermino: "2026-10-31T18:00:00.000Z",
    fechaBaja: null,
  }),
  [
    { anio: 2026, mes: 9 },
    { anio: 2026, mes: 10 },
  ],
);
assert.deepEqual(
  periodosObligatorios({
    hoy: { anio: 2026, mes: 12, dia: 16 },
    estadoPrestacion: "Activa",
    fechaActivacion: "2026-11-20T18:00:00.000Z",
    fechaTermino: null,
    fechaBaja: null,
  }),
  [{ anio: 2026, mes: 11 }],
);
assert.deepEqual(mesAnterior(2026, 1), { anio: 2025, mes: 12 });

const base = {
  anio: 2026,
  mes: 11,
};

assert.equal(
  debiaRegistrarHoras({
    ...base,
    estadoPrestacion: "Pendiente de activación",
    fechaActivacion: null,
    fechaTermino: null,
    fechaBaja: null,
  }),
  false,
);

assert.equal(
  debiaRegistrarHoras({
    ...base,
    estadoPrestacion: "Activa",
    fechaActivacion: "2026-11-20T18:00:00.000Z",
    fechaTermino: null,
    fechaBaja: null,
  }),
  true,
);

assert.equal(
  debiaRegistrarHoras({
    ...base,
    estadoPrestacion: "Activa",
    fechaActivacion: "2026-12-02T18:00:00.000Z",
    fechaTermino: null,
    fechaBaja: null,
  }),
  false,
);

assert.equal(
  debiaRegistrarHoras({
    ...base,
    estadoPrestacion: "Finalizada",
    fechaActivacion: "2026-10-01T18:00:00.000Z",
    fechaTermino: "2026-11-05T18:00:00.000Z",
    fechaBaja: null,
  }),
  true,
);

assert.equal(
  debiaRegistrarHoras({
    ...base,
    estadoPrestacion: "Finalizada",
    fechaActivacion: "2026-09-01T18:00:00.000Z",
    fechaTermino: "2026-10-31T18:00:00.000Z",
    fechaBaja: null,
  }),
  false,
);

assert.equal(
  debiaRegistrarHoras({
    ...base,
    estadoPrestacion: "Dada de baja",
    fechaActivacion: "2026-11-02T18:00:00.000Z",
    fechaTermino: null,
    fechaBaja: "2026-11-18T18:00:00.000Z",
  }),
  true,
);

assert.equal(
  debiaRegistrarHoras({
    ...base,
    estadoPrestacion: "Dada de baja",
    fechaActivacion: "2026-08-01T18:00:00.000Z",
    fechaTermino: null,
    fechaBaja: "2026-10-15T18:00:00.000Z",
  }),
  false,
);

assert.deepEqual(diaCalendarioMexico("2026-12-01"), {
  anio: 2026,
  mes: 12,
  dia: 1,
});
assert.deepEqual(diaCalendarioMexico("2026-12-01T18:00:00.000Z"), {
  anio: 2026,
  mes: 12,
  dia: 1,
});

const completo = resumenHoras(100, [{ id: 1, anio: 2026, mes: 1, horas: 100 }]);
assert.equal(
  validarTerminacion({
    fechaActivacion: "2026-11-01T18:00:00.000Z",
    fechaRecepcion: "2026-10-31",
    resumen: completo,
  }),
  "La fecha de terminación no puede ser anterior a la fecha de presentación.",
);
assert.equal(
  validarTerminacion({
    fechaActivacion: "2026-11-01T18:00:00.000Z",
    fechaRecepcion: "2026-12-01",
    resumen: alumnoB,
  }),
  "No se puede finalizar la prestación porque las horas acumuladas no cubren las horas requeridas.",
);
assert.equal(
  validarTerminacion({
    fechaActivacion: null,
    fechaRecepcion: "2026-12-01",
    resumen: completo,
  }),
  "No se puede registrar la terminación sin la carta de presentación.",
);
assert.equal(
  validarTerminacion({
    fechaActivacion: "2026-11-01T18:00:00.000Z",
    fechaRecepcion: "2026-12-01",
    resumen: completo,
  }),
  null,
);
assert.equal(
  validarTerminacion({
    fechaActivacion: "2026-11-01T18:00:00.000Z",
    fechaRecepcion: "2026-12-01",
    resumen: sinDato,
  }),
  "No se puede finalizar la prestación porque la solicitud no tiene horas requeridas válidas.",
);

const hoy = partesMexico();
assert.equal(hoy.mes >= 1 && hoy.mes <= 12, true);
assert.equal(hoy.dia >= 1 && hoy.dia <= 31, true);

console.log("verificacion-local: ok");
