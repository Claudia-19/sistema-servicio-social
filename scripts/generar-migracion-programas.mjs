import { writeFileSync } from "node:fs";

const dependenciasNuevas = [
  { clave: "INST_DIF", nombre: "Sistema DIF Municipal", areaId: 15, soloSiAreaLibre: true },
  { clave: "INST_JUVENTUD", nombre: "Instituto Municipal para la Juventud de Pachuca", areaId: 19, soloSiAreaLibre: true },
  { clave: "SEC_PARTICULAR", nombre: "Secretaría Particular", areaId: 11, soloSiAreaLibre: false },
  { clave: "INST_ADICCIONES", nombre: "Instituto Municipal para la Prevención de Adicciones", areaId: 17, soloSiAreaLibre: true },
  { clave: "INST_CULTURA", nombre: "Instituto Municipal de la Cultura", areaId: 20, soloSiAreaLibre: true },
  { clave: "INST_IMIP", nombre: "Instituto Municipal de Investigación y Planeación", areaId: 16, soloSiAreaLibre: true },
  { clave: "INST_DEPORTE", nombre: "Instituto Municipal del Deporte", areaId: 18, soloSiAreaLibre: true },
];

const programas = [
  ["SEC_ADMIN", 2, "ADMINISTRACIÓN", "14P15-3B026D091F046-SSA", "La Administración al Interior del Gobierno Municipal", ["Lic. en Psicología", "Lic. en Administración", "Lic. en Sistemas Computacionales", "Lic. en Contaduría", "Lic. en Derecho", "Técnico en Electricidad", "Técnico en Programación", "Técnico en Administración en Recursos Humanos", "Técnico en Contabilidad", "Técnico en Logística", "Técnico en Soporte y Mantenimiento de Computo"]],
  ["INST_DIF", 15, "SISTEMA DIF MUNICIPAL", "14P16-3B001D003E002F003-SSA", "Asistencia al Sistema DIF Municipal de Pachuca", ["Lic. en Psicología", "Lic. en Ciencias de la Educación", "Lic. en Derecho", "Lic. en Pedagogía", "Lic. en Diseño Grafico", "Lic. en Administración", "Lic. en Sistemas Computacionales", "Lic. en Trabajo Social", "Lic. en Gastronomía", "Lic. en Nutrición", "Lic. en Intervención Educativa", "Lic. en Psicopedagogía", "Lic. en Terapia Física", "Lic. y Técnico en Puericultura", "Lic. y Técnico en Gericultura", "Técnico en Programación", "Técnico en Contabilidad", "Técnico en Preparación de Alimentos y Bebidas", "Técnico en Soporte y Mantenimiento de Computo"]],
  ["SEC_BIENESTAR", 5, "DESARROLLO HUMANO Y SOCIAL", "14P16-3D006E004F009-SSA", "Fortalecimiento del Desarrollo Social en la Ciudadanía del Municipio de Pachuca", ["Lic. en Sistemas Computacionales", "Lic. en Diseño Grafico", "Lic. en Contaduría", "Lic. en Administración", "Lic. en Trabajo Social", "Lic. en Ciencias de la Comunicación", "Lic. en Arquitectura", "Lic. en Ciencias de la Educación", "Lic. en Historia de México", "Técnico en Programación", "Técnico en Administración en Recursos Humanos", "Técnico en Logística", "Técnico en Soporte y Mantenimiento de Computo", "Técnico en Diseño Gráfico Digital"]],
  ["SEC_MEDIO_AMBIENTE", 7, "MEDIO AMBIENTE Y DESARROLLO SUSTENTABLE", "14P16-3A002C001D020F025-SSA", "Fomentar los Hábitos Ambientales en la Ciudadanía del Municipio de Pachuca", ["Ing. Forestal", "Lic. en Biología", "Lic. en Administración", "Técnico en Administración en Recursos Humanos", "Técnico en Soporte y Mantenimiento de Computo", "Técnico en Contabilidad"]],
  ["SEC_TESORERIA", 3, "TESORERÍA MUNICIPAL", "14P16-3D007F010-SSA", "Fortalecimiento a la Tesorería Municipal", ["Lic. en Arquitectura", "Lic. en Administración", "Lic. en Sistemas Computacionales", "Lic. en Contaduría", "Lic. en Derecho", "Técnico en Construcción", "Técnico en Programación", "Técnico en Administración en Recursos Humanos", "Técnico en Contabilidad", "Técnico en Soporte y Mantenimiento de Computo"]],
  ["SEC_OBRAS", 9, "OBRAS PÚBLICAS, DESARROLLO URBANO, VIVIENDA Y MOVILIDAD", "14P16-3D008F011-SSA", "Fortalecimiento de la Construcción de Obras Públicas y Desarrollo Urbano en el Municipio de Pachuca", ["Lic. en Arquitectura", "Lic. en Construcción", "Lic. en Diseño Grafico", "Lic. en Administración", "Lic. en Sistemas Computacionales", "Técnico en Construcción", "Técnico en Administración en Recursos Humanos", "Técnico en Programación", "Técnico en Logística", "Técnico en Diseño Gráfico Digital"]],
  ["SEC_SERVICIOS", 6, "SERVICIOS PÚBLICOS MUNICIPALES", "14P16-3A001D014F013-SSA", "Fortalecimiento en los Servicios Públicos Municipales", ["Lic. en Sistemas Computacionales", "Lic. en Diseño Grafico", "Lic. en Automotriz", "Lic. en Administración", "Lic. en Derecho", "Lic. en Zootecnia y Veterinaria", "Ing. Forestal", "Técnico en Programación", "Técnico en Administración en Recursos Humanos", "Técnico en Electricidad"]],
  ["SEC_SEGURIDAD", 14, "SEGURIDAD PÚBLICA, TRÁNSITO Y VIALIDAD MUNICIPAL", "14P16-3B009D037F038-SSA", "Fortalecer y Salvaguardar la Integridad Física de la Ciudadanía del Municipio de Pachuca", ["Lic. en Derecho", "Lic. en Psicología", "Lic. en Administración", "Lic. en Contaduría", "Lic. en Sistemas Computacionales", "Lic. en Criminología", "Técnico en Administración en Recursos Humanos", "Técnico en Contabilidad"]],
  ["INST_JUVENTUD", 19, "INSTITUTO MUNICIPAL PARA LA JUVENTUD DE PACHUCA", "14P16-3B007D028F032-SSA", "Fortalecimiento a los Jóvenes de Pachuca", ["Lic. en Administración", "Lic. en Psicología", "Lic. en Sistemas Computacionales", "Lic. en Mercadotecnia", "Lic. en Diseño Grafico", "Técnico en Programación", "Lic. en Ciencias de la Comunicación"]],
  ["SEC_CONTRALORIA", 13, "SECRETARÍA DE CONTRALORÍA", "14P16-3D018F023-SSA", "Fortalecimiento de los Procedimientos de la Gestión Pública Municipal", ["Lic. en Arquitectura", "Lic. en Administración", "Lic. en Sistemas Computacionales", "Lic. en Contaduría", "Lic. en Derecho", "Ing. Civil", "Técnico en Programación", "Técnico en Administración en Recursos Humanos", "Técnico en Soporte y Mantenimiento de Computo"]],
  ["SEC_GENERAL", 1, "SECRETARÍA GENERAL MUNICIPAL", "14P16-3D019F024-SSA", "Fortalecimiento de la Política Interna de Pachuca", ["Lic. en Contaduría", "Lic. en Ciencias de la Comunicación", "Lic. en Derecho", "Ing. En Financiera", "Lic. en Administración", "Lic. en Sistemas Computacionales", "Técnico en Administración en Recursos Humanos", "Técnico en Logística", "Técnico en Programación", "Técnico en Soporte y Mantenimiento de Computo"]],
  ["SEC_PARTICULAR", 11, "SECRETARÍA PARTICULAR", "14P16-3D060F046-SSA", "Fortalecimiento en la Unidad con la Ciudadanía", ["Lic. en Administración", "Lic. en Derecho", "Lic. en Contaduría", "Lic. en Ciencias de la Comunicación", "Lic. en Mercadotecnia", "Técnico en Programación", "Técnico en Administración en Recursos Humanos", "Técnico en Logística", "Técnico en Soporte y Mantenimiento de Computo"]],
  ["INST_ADICCIONES", 17, "INSTITUTO MUNICIPAL PARA LA PREVENCIÓN DE ADICCIONES", "14P16-3B004D022F027-SSA", "Fortalecimiento en Prevención de Adicciones", ["Lic. en Sistemas Computacionales", "Lic. en Psicología", "Lic. en Diseño Grafico", "Lic. en Contaduría", "Lic. en Administración", "Lic. en Mercadotecnia", "Técnico en Programación", "Técnico en Administración en Recursos Humanos", "Técnico en Logística", "Técnico en Soporte y Mantenimiento de Computo"]],
  ["SEC_DES_ECONOMICO", 4, "DESARROLLO ECONÓMICO", "14P16-3D027F031-SSA", "Fortalecimiento de la Actividad Económica en el Municipio de Pachuca", ["Lic. en Diseño Gráfico", "Lic. en Diseño Gráfico Digital", "Lic. en Comercio Exterior", "Lic. en Turismo", "Lic. en Administración", "Lic. en Ingeniería en Negocios", "Lic. en Arquitectura", "Lic. en Administración de Empresas", "Lic. en Administración de Empresas Turísticas", "Lic. en Gestión Turística y Gastronómica", "Lic.- en Ingeniería Civil", "Técnico en Logística", "Técnico en Programación", "Técnico en Administración en Recursos Humanos", "Técnico en Soporte y Mantenimiento de Computo", "Técnico en Secretaria Ejecutivo Bilingüe", "Técnico en Servicios y Hospedajes"]],
  ["INST_CULTURA", 20, "INSTITUTO MUNICIPAL DE LA CULTURA", "14P16-3D029E013F033-SSA", "Reforzando el Desarrollo Integral a través del Arte y la Cultura", ["Lic. en Diseño Gráfico", "Lic. en Ciencias de la Comunicación", "Lic. en Administración", "Lic. en Danza", "Lic. en Artes", "Lic. en Sistemas Computacionales", "Lic. en Mercadotecnia", "Técnico en Logística", "Técnico en Programación", "Técnico en Administración en Recursos Humanos", "Técnico en Soporte y Mantenimiento de Computo"]],
  ["SEC_PLANEACION", 10, "SECRETARÍA DE PLANEACIÓN E INVESTIGACIÓN", "14P16-3D030F034-SSA", "Fortalecimiento de Proyectos Estratégicos en la Administración Pública Municipal", ["Lic. en Contaduría", "Lic. en Sistemas Computacionales", "Lic. en Derecho", "Lic. en Administración", "Técnico en Logística", "Técnico en Administración en Recursos Humanos", "Técnico en Contabilidad", "Técnico en Programación", "Técnico en Soporte y Mantenimiento de Computo"]],
  ["INST_IMIP", 16, "INSTITUTO MUNICIPAL DE INVESTIGACIÓN Y PLANEACIÓN", "14P16-3D023E010F028-SSA", "Planeación e Investigación Municipal", ["Lic. en Arquitectura", "Lic. en Ciencias Políticas y Administración Pública", "Lic. en Comunicación", "Lic. en Historia de México", "Lic. en Diseño Gráfico", "Técnico en Programación", "Técnico en Administración en Recursos Humanos", "Técnico en Soporte y Mantenimiento de Computo"]],
  ["SEC_MUJERES", 8, "SECRETARÍA DE LAS MUJERES DE PACHUCA", "14P16-3B006D025F029-SSA", "Fortalecimiento Municipal para las Mujeres de Pachuca", ["Lic. en Diseño Grafico", "Lic. en Psicología", "Lic. en Mercadotecnia", "Lic. en Administración", "Lic. en Trabajo Social", "Lic. en Derecho", "Técnico en Administración en Recursos Humanos", "Técnico en Soporte y Mantenimiento de Computo"]],
  ["INST_DEPORTE", 18, "INSTITUTO MUNICIPAL DEL DEPORTE", "14P16-3B019D084E054F060-SSA", "Fortalecimiento al Instituto Municipal del Deporte", ["Lic. en Diseño Grafico", "Lic. en Educación Física", "Lic. en Nutrición", "Lic. en Comunicación", "Lic. en Administración", "Lic. en Mercadotecnia", "Lic. en Psicología", "Técnico en Logística", "Técnico en Programación", "Técnico en Administración en Recursos Humanos", "Técnico en Soporte y Mantenimiento de Computo", "Técnico en Diseño Gráfico Digital"]],
];

const sqlTexto = (valor) => `'${valor.replaceAll("'", "''")}'`;

const lineas = [];
lineas.push(`-- Catálogo oficial de programas de servicio social (SEMSYS).`);
lineas.push(`-- Migración aditiva: no borra tablas, no vacía datos y no modifica solicitudes ni asignaciones.`);
lineas.push(`-- Las dependencias que ya existen se conservan. Solo se agregan las que faltan.`);
lineas.push(``);
lineas.push(`create table if not exists public.programas_servicio (`);
lineas.push(`  id bigint generated always as identity primary key,`);
lineas.push(`  dependencia_id bigint references public.dependencias (id),`);
lineas.push(`  area_id bigint references public.areas (id),`);
lineas.push(`  nombre_documento text not null,`);
lineas.push(`  clave text not null,`);
lineas.push(`  nombre text not null,`);
lineas.push(`  created_at timestamptz not null default now()`);
lineas.push(`);`);
lineas.push(``);
lineas.push(`create unique index if not exists programas_servicio_clave_key`);
lineas.push(`  on public.programas_servicio (clave);`);
lineas.push(``);
lineas.push(`create table if not exists public.programas_perfiles (`);
lineas.push(`  id bigint generated always as identity primary key,`);
lineas.push(`  programa_id bigint not null references public.programas_servicio (id) on delete cascade,`);
lineas.push(`  nombre text not null,`);
lineas.push(`  unique (programa_id, nombre)`);
lineas.push(`);`);
lineas.push(``);

for (const dependencia of dependenciasNuevas) {
  lineas.push(`insert into public.dependencias (clave, nombre, activo)`);
  lineas.push(`select ${sqlTexto(dependencia.clave)}, ${sqlTexto(dependencia.nombre)}, true`);
  lineas.push(`where not exists (`);
  lineas.push(`  select 1 from public.dependencias where clave = ${sqlTexto(dependencia.clave)}`);
  lineas.push(`);`);
  lineas.push(``);
}

lineas.push(`update public.areas as area`);
lineas.push(`set dependencia_id = dependencia.id`);
lineas.push(`from public.dependencias as dependencia`);
lineas.push(`where area.dependencia_id is null`);
lineas.push(`  and (`);
lineas.push(
  dependenciasNuevas
    .filter((item) => item.soloSiAreaLibre)
    .map((item) => `    (area.id = ${item.areaId} and dependencia.clave = ${sqlTexto(item.clave)})`)
    .join("\n    or "),
);
lineas.push(`  );`);
lineas.push(``);
lineas.push(`update public.areas as area`);
lineas.push(`set dependencia_id = particular.id`);
lineas.push(`from public.dependencias as particular, public.dependencias as despacho`);
lineas.push(`where area.id = 11`);
lineas.push(`  and particular.clave = 'SEC_PARTICULAR'`);
lineas.push(`  and despacho.clave = 'DESPACHO_PRESIDENCIA'`);
lineas.push(`  and area.dependencia_id = despacho.id;`);
lineas.push(``);

for (const [claveDependencia, areaId, documento, clave, nombre, perfiles] of programas) {
  lineas.push(`insert into public.programas_servicio (dependencia_id, area_id, nombre_documento, clave, nombre)`);
  lineas.push(`select dependencia.id, ${areaId}, ${sqlTexto(documento)}, ${sqlTexto(clave)}, ${sqlTexto(nombre)}`);
  lineas.push(`from public.dependencias as dependencia`);
  lineas.push(`where dependencia.clave = ${sqlTexto(claveDependencia)}`);
  lineas.push(`  and not exists (`);
  lineas.push(`    select 1 from public.programas_servicio where clave = ${sqlTexto(clave)}`);
  lineas.push(`  );`);
  lineas.push(``);
  const valores = perfiles.map((perfil) => `  (${sqlTexto(perfil)})`).join(",\n");
  lineas.push(`insert into public.programas_perfiles (programa_id, nombre)`);
  lineas.push(`select programa.id, perfil.nombre`);
  lineas.push(`from public.programas_servicio as programa`);
  lineas.push(`join (values`);
  lineas.push(valores);
  lineas.push(`) as perfil (nombre) on true`);
  lineas.push(`where programa.clave = ${sqlTexto(clave)}`);
  lineas.push(`  and not exists (`);
  lineas.push(`    select 1 from public.programas_perfiles existente`);
  lineas.push(`    where existente.programa_id = programa.id`);
  lineas.push(`      and existente.nombre = perfil.nombre`);
  lineas.push(`  );`);
  lineas.push(``);
}

lineas.push(`alter table public.programas_servicio enable row level security;`);
lineas.push(`alter table public.programas_perfiles enable row level security;`);
lineas.push(``);
lineas.push(`grant select on public.programas_servicio to authenticated;`);
lineas.push(`grant select on public.programas_perfiles to authenticated;`);
lineas.push(``);
lineas.push(`do $$`);
lineas.push(`begin`);
lineas.push(`  if not exists (`);
lineas.push(`    select 1 from pg_policies`);
lineas.push(`    where schemaname = 'public' and tablename = 'programas_servicio' and policyname = 'programas_servicio_select'`);
lineas.push(`  ) then`);
lineas.push(`    create policy programas_servicio_select on public.programas_servicio`);
lineas.push(`      for select to authenticated`);
lineas.push(`      using (`);
lineas.push(`        exists (`);
lineas.push(`          select 1 from public.usuarios as usuario`);
lineas.push(`          where usuario.id = auth.uid()`);
lineas.push(`            and usuario.activo = true`);
lineas.push(`            and (`);
lineas.push(`              usuario.rol_id in (2, 4)`);
lineas.push(`              or usuario.dependencia_id = programas_servicio.dependencia_id`);
lineas.push(`              or usuario.area_id = programas_servicio.area_id`);
lineas.push(`            )`);
lineas.push(`        )`);
lineas.push(`      );`);
lineas.push(`  end if;`);
lineas.push(``);
lineas.push(`  if not exists (`);
lineas.push(`    select 1 from pg_policies`);
lineas.push(`    where schemaname = 'public' and tablename = 'programas_perfiles' and policyname = 'programas_perfiles_select'`);
lineas.push(`  ) then`);
lineas.push(`    create policy programas_perfiles_select on public.programas_perfiles`);
lineas.push(`      for select to authenticated`);
lineas.push(`      using (`);
lineas.push(`        exists (`);
lineas.push(`          select 1 from public.programas_servicio as programa`);
lineas.push(`          where programa.id = programas_perfiles.programa_id`);
lineas.push(`        )`);
lineas.push(`      );`);
lineas.push(`  end if;`);
lineas.push(`end $$;`);
lineas.push(``);

const destino = new URL(
  "../supabase/migrations/20261126_programas_oficiales.sql",
  import.meta.url,
);
writeFileSync(destino, lineas.join("\n"), "utf8");
const perfiles = programas.reduce((total, programa) => total + programa[5].length, 0);
console.log(`programas ${programas.length} perfiles ${perfiles} dependencias_nuevas ${dependenciasNuevas.length}`);
