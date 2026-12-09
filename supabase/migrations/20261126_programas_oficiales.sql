-- Catálogo oficial de programas de servicio social (SEMSYS).
-- Migración aditiva: no borra tablas, no vacía datos y no modifica solicitudes ni asignaciones.
-- Las dependencias que ya existen se conservan. Solo se agregan las que faltan.

create table if not exists public.programas_servicio (
  id bigint generated always as identity primary key,
  dependencia_id bigint references public.dependencias (id),
  area_id bigint references public.areas (id),
  nombre_documento text not null,
  clave text not null,
  nombre text not null,
  created_at timestamptz not null default now()
);

create unique index if not exists programas_servicio_clave_key
  on public.programas_servicio (clave);

create table if not exists public.programas_perfiles (
  id bigint generated always as identity primary key,
  programa_id bigint not null references public.programas_servicio (id) on delete cascade,
  nombre text not null,
  unique (programa_id, nombre)
);

insert into public.dependencias (clave, nombre, activo)
select 'INST_DIF', 'Sistema DIF Municipal', true
where not exists (
  select 1 from public.dependencias where clave = 'INST_DIF'
);

insert into public.dependencias (clave, nombre, activo)
select 'INST_JUVENTUD', 'Instituto Municipal para la Juventud de Pachuca', true
where not exists (
  select 1 from public.dependencias where clave = 'INST_JUVENTUD'
);

insert into public.dependencias (clave, nombre, activo)
select 'SEC_PARTICULAR', 'Secretaría Particular', true
where not exists (
  select 1 from public.dependencias where clave = 'SEC_PARTICULAR'
);

insert into public.dependencias (clave, nombre, activo)
select 'INST_ADICCIONES', 'Instituto Municipal para la Prevención de Adicciones', true
where not exists (
  select 1 from public.dependencias where clave = 'INST_ADICCIONES'
);

insert into public.dependencias (clave, nombre, activo)
select 'INST_CULTURA', 'Instituto Municipal de la Cultura', true
where not exists (
  select 1 from public.dependencias where clave = 'INST_CULTURA'
);

insert into public.dependencias (clave, nombre, activo)
select 'INST_IMIP', 'Instituto Municipal de Investigación y Planeación', true
where not exists (
  select 1 from public.dependencias where clave = 'INST_IMIP'
);

insert into public.dependencias (clave, nombre, activo)
select 'INST_DEPORTE', 'Instituto Municipal del Deporte', true
where not exists (
  select 1 from public.dependencias where clave = 'INST_DEPORTE'
);

update public.areas as area
set dependencia_id = dependencia.id
from public.dependencias as dependencia
where area.dependencia_id is null
  and (
    (area.id = 15 and dependencia.clave = 'INST_DIF')
    or     (area.id = 19 and dependencia.clave = 'INST_JUVENTUD')
    or     (area.id = 17 and dependencia.clave = 'INST_ADICCIONES')
    or     (area.id = 20 and dependencia.clave = 'INST_CULTURA')
    or     (area.id = 16 and dependencia.clave = 'INST_IMIP')
    or     (area.id = 18 and dependencia.clave = 'INST_DEPORTE')
  );

update public.areas as area
set dependencia_id = particular.id
from public.dependencias as particular, public.dependencias as despacho
where area.id = 11
  and particular.clave = 'SEC_PARTICULAR'
  and despacho.clave = 'DESPACHO_PRESIDENCIA'
  and area.dependencia_id = despacho.id;

insert into public.programas_servicio (dependencia_id, area_id, nombre_documento, clave, nombre)
select dependencia.id, 2, 'ADMINISTRACIÓN', '14P15-3B026D091F046-SSA', 'La Administración al Interior del Gobierno Municipal'
from public.dependencias as dependencia
where dependencia.clave = 'SEC_ADMIN'
  and not exists (
    select 1 from public.programas_servicio where clave = '14P15-3B026D091F046-SSA'
  );

insert into public.programas_perfiles (programa_id, nombre)
select programa.id, perfil.nombre
from public.programas_servicio as programa
join (values
  ('Lic. en Psicología'),
  ('Lic. en Administración'),
  ('Lic. en Sistemas Computacionales'),
  ('Lic. en Contaduría'),
  ('Lic. en Derecho'),
  ('Técnico en Electricidad'),
  ('Técnico en Programación'),
  ('Técnico en Administración en Recursos Humanos'),
  ('Técnico en Contabilidad'),
  ('Técnico en Logística'),
  ('Técnico en Soporte y Mantenimiento de Computo')
) as perfil (nombre) on true
where programa.clave = '14P15-3B026D091F046-SSA'
  and not exists (
    select 1 from public.programas_perfiles existente
    where existente.programa_id = programa.id
      and existente.nombre = perfil.nombre
  );

insert into public.programas_servicio (dependencia_id, area_id, nombre_documento, clave, nombre)
select dependencia.id, 15, 'SISTEMA DIF MUNICIPAL', '14P16-3B001D003E002F003-SSA', 'Asistencia al Sistema DIF Municipal de Pachuca'
from public.dependencias as dependencia
where dependencia.clave = 'INST_DIF'
  and not exists (
    select 1 from public.programas_servicio where clave = '14P16-3B001D003E002F003-SSA'
  );

insert into public.programas_perfiles (programa_id, nombre)
select programa.id, perfil.nombre
from public.programas_servicio as programa
join (values
  ('Lic. en Psicología'),
  ('Lic. en Ciencias de la Educación'),
  ('Lic. en Derecho'),
  ('Lic. en Pedagogía'),
  ('Lic. en Diseño Grafico'),
  ('Lic. en Administración'),
  ('Lic. en Sistemas Computacionales'),
  ('Lic. en Trabajo Social'),
  ('Lic. en Gastronomía'),
  ('Lic. en Nutrición'),
  ('Lic. en Intervención Educativa'),
  ('Lic. en Psicopedagogía'),
  ('Lic. en Terapia Física'),
  ('Lic. y Técnico en Puericultura'),
  ('Lic. y Técnico en Gericultura'),
  ('Técnico en Programación'),
  ('Técnico en Contabilidad'),
  ('Técnico en Preparación de Alimentos y Bebidas'),
  ('Técnico en Soporte y Mantenimiento de Computo')
) as perfil (nombre) on true
where programa.clave = '14P16-3B001D003E002F003-SSA'
  and not exists (
    select 1 from public.programas_perfiles existente
    where existente.programa_id = programa.id
      and existente.nombre = perfil.nombre
  );

insert into public.programas_servicio (dependencia_id, area_id, nombre_documento, clave, nombre)
select dependencia.id, 5, 'DESARROLLO HUMANO Y SOCIAL', '14P16-3D006E004F009-SSA', 'Fortalecimiento del Desarrollo Social en la Ciudadanía del Municipio de Pachuca'
from public.dependencias as dependencia
where dependencia.clave = 'SEC_BIENESTAR'
  and not exists (
    select 1 from public.programas_servicio where clave = '14P16-3D006E004F009-SSA'
  );

insert into public.programas_perfiles (programa_id, nombre)
select programa.id, perfil.nombre
from public.programas_servicio as programa
join (values
  ('Lic. en Sistemas Computacionales'),
  ('Lic. en Diseño Grafico'),
  ('Lic. en Contaduría'),
  ('Lic. en Administración'),
  ('Lic. en Trabajo Social'),
  ('Lic. en Ciencias de la Comunicación'),
  ('Lic. en Arquitectura'),
  ('Lic. en Ciencias de la Educación'),
  ('Lic. en Historia de México'),
  ('Técnico en Programación'),
  ('Técnico en Administración en Recursos Humanos'),
  ('Técnico en Logística'),
  ('Técnico en Soporte y Mantenimiento de Computo'),
  ('Técnico en Diseño Gráfico Digital')
) as perfil (nombre) on true
where programa.clave = '14P16-3D006E004F009-SSA'
  and not exists (
    select 1 from public.programas_perfiles existente
    where existente.programa_id = programa.id
      and existente.nombre = perfil.nombre
  );

insert into public.programas_servicio (dependencia_id, area_id, nombre_documento, clave, nombre)
select dependencia.id, 7, 'MEDIO AMBIENTE Y DESARROLLO SUSTENTABLE', '14P16-3A002C001D020F025-SSA', 'Fomentar los Hábitos Ambientales en la Ciudadanía del Municipio de Pachuca'
from public.dependencias as dependencia
where dependencia.clave = 'SEC_MEDIO_AMBIENTE'
  and not exists (
    select 1 from public.programas_servicio where clave = '14P16-3A002C001D020F025-SSA'
  );

insert into public.programas_perfiles (programa_id, nombre)
select programa.id, perfil.nombre
from public.programas_servicio as programa
join (values
  ('Ing. Forestal'),
  ('Lic. en Biología'),
  ('Lic. en Administración'),
  ('Técnico en Administración en Recursos Humanos'),
  ('Técnico en Soporte y Mantenimiento de Computo'),
  ('Técnico en Contabilidad')
) as perfil (nombre) on true
where programa.clave = '14P16-3A002C001D020F025-SSA'
  and not exists (
    select 1 from public.programas_perfiles existente
    where existente.programa_id = programa.id
      and existente.nombre = perfil.nombre
  );

insert into public.programas_servicio (dependencia_id, area_id, nombre_documento, clave, nombre)
select dependencia.id, 3, 'TESORERÍA MUNICIPAL', '14P16-3D007F010-SSA', 'Fortalecimiento a la Tesorería Municipal'
from public.dependencias as dependencia
where dependencia.clave = 'SEC_TESORERIA'
  and not exists (
    select 1 from public.programas_servicio where clave = '14P16-3D007F010-SSA'
  );

insert into public.programas_perfiles (programa_id, nombre)
select programa.id, perfil.nombre
from public.programas_servicio as programa
join (values
  ('Lic. en Arquitectura'),
  ('Lic. en Administración'),
  ('Lic. en Sistemas Computacionales'),
  ('Lic. en Contaduría'),
  ('Lic. en Derecho'),
  ('Técnico en Construcción'),
  ('Técnico en Programación'),
  ('Técnico en Administración en Recursos Humanos'),
  ('Técnico en Contabilidad'),
  ('Técnico en Soporte y Mantenimiento de Computo')
) as perfil (nombre) on true
where programa.clave = '14P16-3D007F010-SSA'
  and not exists (
    select 1 from public.programas_perfiles existente
    where existente.programa_id = programa.id
      and existente.nombre = perfil.nombre
  );

insert into public.programas_servicio (dependencia_id, area_id, nombre_documento, clave, nombre)
select dependencia.id, 9, 'OBRAS PÚBLICAS, DESARROLLO URBANO, VIVIENDA Y MOVILIDAD', '14P16-3D008F011-SSA', 'Fortalecimiento de la Construcción de Obras Públicas y Desarrollo Urbano en el Municipio de Pachuca'
from public.dependencias as dependencia
where dependencia.clave = 'SEC_OBRAS'
  and not exists (
    select 1 from public.programas_servicio where clave = '14P16-3D008F011-SSA'
  );

insert into public.programas_perfiles (programa_id, nombre)
select programa.id, perfil.nombre
from public.programas_servicio as programa
join (values
  ('Lic. en Arquitectura'),
  ('Lic. en Construcción'),
  ('Lic. en Diseño Grafico'),
  ('Lic. en Administración'),
  ('Lic. en Sistemas Computacionales'),
  ('Técnico en Construcción'),
  ('Técnico en Administración en Recursos Humanos'),
  ('Técnico en Programación'),
  ('Técnico en Logística'),
  ('Técnico en Diseño Gráfico Digital')
) as perfil (nombre) on true
where programa.clave = '14P16-3D008F011-SSA'
  and not exists (
    select 1 from public.programas_perfiles existente
    where existente.programa_id = programa.id
      and existente.nombre = perfil.nombre
  );

insert into public.programas_servicio (dependencia_id, area_id, nombre_documento, clave, nombre)
select dependencia.id, 6, 'SERVICIOS PÚBLICOS MUNICIPALES', '14P16-3A001D014F013-SSA', 'Fortalecimiento en los Servicios Públicos Municipales'
from public.dependencias as dependencia
where dependencia.clave = 'SEC_SERVICIOS'
  and not exists (
    select 1 from public.programas_servicio where clave = '14P16-3A001D014F013-SSA'
  );

insert into public.programas_perfiles (programa_id, nombre)
select programa.id, perfil.nombre
from public.programas_servicio as programa
join (values
  ('Lic. en Sistemas Computacionales'),
  ('Lic. en Diseño Grafico'),
  ('Lic. en Automotriz'),
  ('Lic. en Administración'),
  ('Lic. en Derecho'),
  ('Lic. en Zootecnia y Veterinaria'),
  ('Ing. Forestal'),
  ('Técnico en Programación'),
  ('Técnico en Administración en Recursos Humanos'),
  ('Técnico en Electricidad')
) as perfil (nombre) on true
where programa.clave = '14P16-3A001D014F013-SSA'
  and not exists (
    select 1 from public.programas_perfiles existente
    where existente.programa_id = programa.id
      and existente.nombre = perfil.nombre
  );

insert into public.programas_servicio (dependencia_id, area_id, nombre_documento, clave, nombre)
select dependencia.id, 14, 'SEGURIDAD PÚBLICA, TRÁNSITO Y VIALIDAD MUNICIPAL', '14P16-3B009D037F038-SSA', 'Fortalecer y Salvaguardar la Integridad Física de la Ciudadanía del Municipio de Pachuca'
from public.dependencias as dependencia
where dependencia.clave = 'SEC_SEGURIDAD'
  and not exists (
    select 1 from public.programas_servicio where clave = '14P16-3B009D037F038-SSA'
  );

insert into public.programas_perfiles (programa_id, nombre)
select programa.id, perfil.nombre
from public.programas_servicio as programa
join (values
  ('Lic. en Derecho'),
  ('Lic. en Psicología'),
  ('Lic. en Administración'),
  ('Lic. en Contaduría'),
  ('Lic. en Sistemas Computacionales'),
  ('Lic. en Criminología'),
  ('Técnico en Administración en Recursos Humanos'),
  ('Técnico en Contabilidad')
) as perfil (nombre) on true
where programa.clave = '14P16-3B009D037F038-SSA'
  and not exists (
    select 1 from public.programas_perfiles existente
    where existente.programa_id = programa.id
      and existente.nombre = perfil.nombre
  );

insert into public.programas_servicio (dependencia_id, area_id, nombre_documento, clave, nombre)
select dependencia.id, 19, 'INSTITUTO MUNICIPAL PARA LA JUVENTUD DE PACHUCA', '14P16-3B007D028F032-SSA', 'Fortalecimiento a los Jóvenes de Pachuca'
from public.dependencias as dependencia
where dependencia.clave = 'INST_JUVENTUD'
  and not exists (
    select 1 from public.programas_servicio where clave = '14P16-3B007D028F032-SSA'
  );

insert into public.programas_perfiles (programa_id, nombre)
select programa.id, perfil.nombre
from public.programas_servicio as programa
join (values
  ('Lic. en Administración'),
  ('Lic. en Psicología'),
  ('Lic. en Sistemas Computacionales'),
  ('Lic. en Mercadotecnia'),
  ('Lic. en Diseño Grafico'),
  ('Técnico en Programación'),
  ('Lic. en Ciencias de la Comunicación')
) as perfil (nombre) on true
where programa.clave = '14P16-3B007D028F032-SSA'
  and not exists (
    select 1 from public.programas_perfiles existente
    where existente.programa_id = programa.id
      and existente.nombre = perfil.nombre
  );

insert into public.programas_servicio (dependencia_id, area_id, nombre_documento, clave, nombre)
select dependencia.id, 13, 'SECRETARÍA DE CONTRALORÍA', '14P16-3D018F023-SSA', 'Fortalecimiento de los Procedimientos de la Gestión Pública Municipal'
from public.dependencias as dependencia
where dependencia.clave = 'SEC_CONTRALORIA'
  and not exists (
    select 1 from public.programas_servicio where clave = '14P16-3D018F023-SSA'
  );

insert into public.programas_perfiles (programa_id, nombre)
select programa.id, perfil.nombre
from public.programas_servicio as programa
join (values
  ('Lic. en Arquitectura'),
  ('Lic. en Administración'),
  ('Lic. en Sistemas Computacionales'),
  ('Lic. en Contaduría'),
  ('Lic. en Derecho'),
  ('Ing. Civil'),
  ('Técnico en Programación'),
  ('Técnico en Administración en Recursos Humanos'),
  ('Técnico en Soporte y Mantenimiento de Computo')
) as perfil (nombre) on true
where programa.clave = '14P16-3D018F023-SSA'
  and not exists (
    select 1 from public.programas_perfiles existente
    where existente.programa_id = programa.id
      and existente.nombre = perfil.nombre
  );

insert into public.programas_servicio (dependencia_id, area_id, nombre_documento, clave, nombre)
select dependencia.id, 1, 'SECRETARÍA GENERAL MUNICIPAL', '14P16-3D019F024-SSA', 'Fortalecimiento de la Política Interna de Pachuca'
from public.dependencias as dependencia
where dependencia.clave = 'SEC_GENERAL'
  and not exists (
    select 1 from public.programas_servicio where clave = '14P16-3D019F024-SSA'
  );

insert into public.programas_perfiles (programa_id, nombre)
select programa.id, perfil.nombre
from public.programas_servicio as programa
join (values
  ('Lic. en Contaduría'),
  ('Lic. en Ciencias de la Comunicación'),
  ('Lic. en Derecho'),
  ('Ing. En Financiera'),
  ('Lic. en Administración'),
  ('Lic. en Sistemas Computacionales'),
  ('Técnico en Administración en Recursos Humanos'),
  ('Técnico en Logística'),
  ('Técnico en Programación'),
  ('Técnico en Soporte y Mantenimiento de Computo')
) as perfil (nombre) on true
where programa.clave = '14P16-3D019F024-SSA'
  and not exists (
    select 1 from public.programas_perfiles existente
    where existente.programa_id = programa.id
      and existente.nombre = perfil.nombre
  );

insert into public.programas_servicio (dependencia_id, area_id, nombre_documento, clave, nombre)
select dependencia.id, 11, 'SECRETARÍA PARTICULAR', '14P16-3D060F046-SSA', 'Fortalecimiento en la Unidad con la Ciudadanía'
from public.dependencias as dependencia
where dependencia.clave = 'SEC_PARTICULAR'
  and not exists (
    select 1 from public.programas_servicio where clave = '14P16-3D060F046-SSA'
  );

insert into public.programas_perfiles (programa_id, nombre)
select programa.id, perfil.nombre
from public.programas_servicio as programa
join (values
  ('Lic. en Administración'),
  ('Lic. en Derecho'),
  ('Lic. en Contaduría'),
  ('Lic. en Ciencias de la Comunicación'),
  ('Lic. en Mercadotecnia'),
  ('Técnico en Programación'),
  ('Técnico en Administración en Recursos Humanos'),
  ('Técnico en Logística'),
  ('Técnico en Soporte y Mantenimiento de Computo')
) as perfil (nombre) on true
where programa.clave = '14P16-3D060F046-SSA'
  and not exists (
    select 1 from public.programas_perfiles existente
    where existente.programa_id = programa.id
      and existente.nombre = perfil.nombre
  );

insert into public.programas_servicio (dependencia_id, area_id, nombre_documento, clave, nombre)
select dependencia.id, 17, 'INSTITUTO MUNICIPAL PARA LA PREVENCIÓN DE ADICCIONES', '14P16-3B004D022F027-SSA', 'Fortalecimiento en Prevención de Adicciones'
from public.dependencias as dependencia
where dependencia.clave = 'INST_ADICCIONES'
  and not exists (
    select 1 from public.programas_servicio where clave = '14P16-3B004D022F027-SSA'
  );

insert into public.programas_perfiles (programa_id, nombre)
select programa.id, perfil.nombre
from public.programas_servicio as programa
join (values
  ('Lic. en Sistemas Computacionales'),
  ('Lic. en Psicología'),
  ('Lic. en Diseño Grafico'),
  ('Lic. en Contaduría'),
  ('Lic. en Administración'),
  ('Lic. en Mercadotecnia'),
  ('Técnico en Programación'),
  ('Técnico en Administración en Recursos Humanos'),
  ('Técnico en Logística'),
  ('Técnico en Soporte y Mantenimiento de Computo')
) as perfil (nombre) on true
where programa.clave = '14P16-3B004D022F027-SSA'
  and not exists (
    select 1 from public.programas_perfiles existente
    where existente.programa_id = programa.id
      and existente.nombre = perfil.nombre
  );

insert into public.programas_servicio (dependencia_id, area_id, nombre_documento, clave, nombre)
select dependencia.id, 4, 'DESARROLLO ECONÓMICO', '14P16-3D027F031-SSA', 'Fortalecimiento de la Actividad Económica en el Municipio de Pachuca'
from public.dependencias as dependencia
where dependencia.clave = 'SEC_DES_ECONOMICO'
  and not exists (
    select 1 from public.programas_servicio where clave = '14P16-3D027F031-SSA'
  );

insert into public.programas_perfiles (programa_id, nombre)
select programa.id, perfil.nombre
from public.programas_servicio as programa
join (values
  ('Lic. en Diseño Gráfico'),
  ('Lic. en Diseño Gráfico Digital'),
  ('Lic. en Comercio Exterior'),
  ('Lic. en Turismo'),
  ('Lic. en Administración'),
  ('Lic. en Ingeniería en Negocios'),
  ('Lic. en Arquitectura'),
  ('Lic. en Administración de Empresas'),
  ('Lic. en Administración de Empresas Turísticas'),
  ('Lic. en Gestión Turística y Gastronómica'),
  ('Lic.- en Ingeniería Civil'),
  ('Técnico en Logística'),
  ('Técnico en Programación'),
  ('Técnico en Administración en Recursos Humanos'),
  ('Técnico en Soporte y Mantenimiento de Computo'),
  ('Técnico en Secretaria Ejecutivo Bilingüe'),
  ('Técnico en Servicios y Hospedajes')
) as perfil (nombre) on true
where programa.clave = '14P16-3D027F031-SSA'
  and not exists (
    select 1 from public.programas_perfiles existente
    where existente.programa_id = programa.id
      and existente.nombre = perfil.nombre
  );

insert into public.programas_servicio (dependencia_id, area_id, nombre_documento, clave, nombre)
select dependencia.id, 20, 'INSTITUTO MUNICIPAL DE LA CULTURA', '14P16-3D029E013F033-SSA', 'Reforzando el Desarrollo Integral a través del Arte y la Cultura'
from public.dependencias as dependencia
where dependencia.clave = 'INST_CULTURA'
  and not exists (
    select 1 from public.programas_servicio where clave = '14P16-3D029E013F033-SSA'
  );

insert into public.programas_perfiles (programa_id, nombre)
select programa.id, perfil.nombre
from public.programas_servicio as programa
join (values
  ('Lic. en Diseño Gráfico'),
  ('Lic. en Ciencias de la Comunicación'),
  ('Lic. en Administración'),
  ('Lic. en Danza'),
  ('Lic. en Artes'),
  ('Lic. en Sistemas Computacionales'),
  ('Lic. en Mercadotecnia'),
  ('Técnico en Logística'),
  ('Técnico en Programación'),
  ('Técnico en Administración en Recursos Humanos'),
  ('Técnico en Soporte y Mantenimiento de Computo')
) as perfil (nombre) on true
where programa.clave = '14P16-3D029E013F033-SSA'
  and not exists (
    select 1 from public.programas_perfiles existente
    where existente.programa_id = programa.id
      and existente.nombre = perfil.nombre
  );

insert into public.programas_servicio (dependencia_id, area_id, nombre_documento, clave, nombre)
select dependencia.id, 10, 'SECRETARÍA DE PLANEACIÓN E INVESTIGACIÓN', '14P16-3D030F034-SSA', 'Fortalecimiento de Proyectos Estratégicos en la Administración Pública Municipal'
from public.dependencias as dependencia
where dependencia.clave = 'SEC_PLANEACION'
  and not exists (
    select 1 from public.programas_servicio where clave = '14P16-3D030F034-SSA'
  );

insert into public.programas_perfiles (programa_id, nombre)
select programa.id, perfil.nombre
from public.programas_servicio as programa
join (values
  ('Lic. en Contaduría'),
  ('Lic. en Sistemas Computacionales'),
  ('Lic. en Derecho'),
  ('Lic. en Administración'),
  ('Técnico en Logística'),
  ('Técnico en Administración en Recursos Humanos'),
  ('Técnico en Contabilidad'),
  ('Técnico en Programación'),
  ('Técnico en Soporte y Mantenimiento de Computo')
) as perfil (nombre) on true
where programa.clave = '14P16-3D030F034-SSA'
  and not exists (
    select 1 from public.programas_perfiles existente
    where existente.programa_id = programa.id
      and existente.nombre = perfil.nombre
  );

insert into public.programas_servicio (dependencia_id, area_id, nombre_documento, clave, nombre)
select dependencia.id, 16, 'INSTITUTO MUNICIPAL DE INVESTIGACIÓN Y PLANEACIÓN', '14P16-3D023E010F028-SSA', 'Planeación e Investigación Municipal'
from public.dependencias as dependencia
where dependencia.clave = 'INST_IMIP'
  and not exists (
    select 1 from public.programas_servicio where clave = '14P16-3D023E010F028-SSA'
  );

insert into public.programas_perfiles (programa_id, nombre)
select programa.id, perfil.nombre
from public.programas_servicio as programa
join (values
  ('Lic. en Arquitectura'),
  ('Lic. en Ciencias Políticas y Administración Pública'),
  ('Lic. en Comunicación'),
  ('Lic. en Historia de México'),
  ('Lic. en Diseño Gráfico'),
  ('Técnico en Programación'),
  ('Técnico en Administración en Recursos Humanos'),
  ('Técnico en Soporte y Mantenimiento de Computo')
) as perfil (nombre) on true
where programa.clave = '14P16-3D023E010F028-SSA'
  and not exists (
    select 1 from public.programas_perfiles existente
    where existente.programa_id = programa.id
      and existente.nombre = perfil.nombre
  );

insert into public.programas_servicio (dependencia_id, area_id, nombre_documento, clave, nombre)
select dependencia.id, 8, 'SECRETARÍA DE LAS MUJERES DE PACHUCA', '14P16-3B006D025F029-SSA', 'Fortalecimiento Municipal para las Mujeres de Pachuca'
from public.dependencias as dependencia
where dependencia.clave = 'SEC_MUJERES'
  and not exists (
    select 1 from public.programas_servicio where clave = '14P16-3B006D025F029-SSA'
  );

insert into public.programas_perfiles (programa_id, nombre)
select programa.id, perfil.nombre
from public.programas_servicio as programa
join (values
  ('Lic. en Diseño Grafico'),
  ('Lic. en Psicología'),
  ('Lic. en Mercadotecnia'),
  ('Lic. en Administración'),
  ('Lic. en Trabajo Social'),
  ('Lic. en Derecho'),
  ('Técnico en Administración en Recursos Humanos'),
  ('Técnico en Soporte y Mantenimiento de Computo')
) as perfil (nombre) on true
where programa.clave = '14P16-3B006D025F029-SSA'
  and not exists (
    select 1 from public.programas_perfiles existente
    where existente.programa_id = programa.id
      and existente.nombre = perfil.nombre
  );

insert into public.programas_servicio (dependencia_id, area_id, nombre_documento, clave, nombre)
select dependencia.id, 18, 'INSTITUTO MUNICIPAL DEL DEPORTE', '14P16-3B019D084E054F060-SSA', 'Fortalecimiento al Instituto Municipal del Deporte'
from public.dependencias as dependencia
where dependencia.clave = 'INST_DEPORTE'
  and not exists (
    select 1 from public.programas_servicio where clave = '14P16-3B019D084E054F060-SSA'
  );

insert into public.programas_perfiles (programa_id, nombre)
select programa.id, perfil.nombre
from public.programas_servicio as programa
join (values
  ('Lic. en Diseño Grafico'),
  ('Lic. en Educación Física'),
  ('Lic. en Nutrición'),
  ('Lic. en Comunicación'),
  ('Lic. en Administración'),
  ('Lic. en Mercadotecnia'),
  ('Lic. en Psicología'),
  ('Técnico en Logística'),
  ('Técnico en Programación'),
  ('Técnico en Administración en Recursos Humanos'),
  ('Técnico en Soporte y Mantenimiento de Computo'),
  ('Técnico en Diseño Gráfico Digital')
) as perfil (nombre) on true
where programa.clave = '14P16-3B019D084E054F060-SSA'
  and not exists (
    select 1 from public.programas_perfiles existente
    where existente.programa_id = programa.id
      and existente.nombre = perfil.nombre
  );

alter table public.programas_servicio enable row level security;
alter table public.programas_perfiles enable row level security;

grant select on public.programas_servicio to authenticated;
grant select on public.programas_perfiles to authenticated;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'programas_servicio' and policyname = 'programas_servicio_select'
  ) then
    create policy programas_servicio_select on public.programas_servicio
      for select to authenticated
      using (
        exists (
          select 1 from public.usuarios as usuario
          where usuario.id = auth.uid()
            and usuario.activo = true
            and (
              usuario.rol_id in (2, 4)
              or usuario.dependencia_id = programas_servicio.dependencia_id
              or usuario.area_id = programas_servicio.area_id
            )
        )
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'programas_perfiles' and policyname = 'programas_perfiles_select'
  ) then
    create policy programas_perfiles_select on public.programas_perfiles
      for select to authenticated
      using (
        exists (
          select 1 from public.programas_servicio as programa
          where programa.id = programas_perfiles.programa_id
        )
      );
  end if;
end $$;
