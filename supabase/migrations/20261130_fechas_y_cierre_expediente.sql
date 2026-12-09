-- Fechas oficiales y cierre de expediente.
-- No modifica registros existentes.
-- No reemplaza activar_asignacion, finalizar_asignacion ni dar_baja_asignacion.
-- fecha_activacion, fecha_termino y fecha_solicitud son timestamp with time zone.
-- El día capturado se guarda a las 12:00 de America/Mexico_City para que,
-- al leerlo en esa zona, siga siendo el mismo día.
-- activar_asignacion(bigint) y finalizar_asignacion(bigint) no se reemplazan.
BEGIN;
do $$
declare
  v_activar text;
  v_finalizar text;
  v_tipo text;
  v_columna text;
begin
  select t.typname
    into v_activar
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  join pg_type t on t.oid = p.proargtypes[0]
  where n.nspname = 'public'
    and p.proname = 'activar_asignacion'
    and p.pronargs = 1;

  select t.typname
    into v_finalizar
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  join pg_type t on t.oid = p.proargtypes[0]
  where n.nspname = 'public'
    and p.proname = 'finalizar_asignacion'
    and p.pronargs = 1;

  if v_activar is distinct from 'int8'
    or v_finalizar is distinct from 'int8' then
    raise exception
      'Firma no confirmada. activar_asignacion=%, finalizar_asignacion=%.',
      coalesce(v_activar, 'no existe'),
      coalesce(v_finalizar, 'no existe');
  end if;

  foreach v_columna in array array[
    'asignaciones.fecha_activacion',
    'asignaciones.fecha_termino',
    'solicitudes.fecha_solicitud'
  ]
  loop
    select c.data_type
      into v_tipo
    from information_schema.columns c
    where c.table_schema = 'public'
      and c.table_name = split_part(v_columna, '.', 1)
      and c.column_name = split_part(v_columna, '.', 2);

    if v_tipo is distinct from 'timestamp with time zone' then
      raise exception
        'Tipo no confirmado para %: %. No se aplicó ningún cambio.',
        v_columna,
        coalesce(v_tipo, 'no existe');
    end if;
  end loop;
end $$;

alter table public.solicitudes
  alter column fecha_solicitud drop default;

alter table public.solicitudes
  alter column fecha_solicitud drop not null;

comment on column public.solicitudes.fecha_solicitud is
  'Fecha oficial de la solicitud. Permanece NULL hasta que RH registra la entrega de la carta de presentación.';

-- Solo la usan las funciones de esta migración. No se otorga a la API.
create or replace function public.fijar_fecha_calendario(
  p_tabla text,
  p_columna text,
  p_id bigint,
  p_fecha date
)
returns date
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_tipo text;
  v_leida date;
  v_instante timestamptz;
begin
  if p_fecha is null or p_id is null then
    raise exception 'La fecha y el registro son obligatorios.';
  end if;

  if not (
    (p_tabla = 'asignaciones' and p_columna in ('fecha_activacion', 'fecha_termino'))
    or (p_tabla = 'solicitudes' and p_columna = 'fecha_solicitud')
  ) then
    raise exception 'No está permitido modificar esa fecha.';
  end if;

  select c.data_type
    into v_tipo
  from information_schema.columns c
  where c.table_schema = 'public'
    and c.table_name = p_tabla
    and c.column_name = p_columna;

  if v_tipo is distinct from 'timestamp with time zone' then
    raise exception 'Tipo no compatible en %.%: %.', p_tabla, p_columna, coalesce(v_tipo, 'no existe');
  end if;

  v_instante := (p_fecha::timestamp + time '12:00') at time zone 'America/Mexico_City';

  execute format(
    'update public.%I set %I = $1 where id = $2',
    p_tabla,
    p_columna
  )
  using v_instante, p_id;

  if not found then
    raise exception 'No se encontró el registro para guardar la fecha.';
  end if;

  execute format(
    'select (%I at time zone ''America/Mexico_City'')::date from public.%I where id = $1',
    p_columna,
    p_tabla
  )
  into v_leida
  using p_id;

  if v_leida is distinct from p_fecha then
    raise exception 'La fecha guardada en %.% no coincide con la fecha capturada.', p_tabla, p_columna;
  end if;

  return v_leida;
end;
$$;

create or replace function public.leer_fecha_calendario(
  p_tabla text,
  p_columna text,
  p_id bigint
)
returns date
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_tipo text;
  v_leida date;
begin
  if p_id is null then
    raise exception 'El registro es obligatorio.';
  end if;

  if not (
    (p_tabla = 'asignaciones' and p_columna in ('fecha_activacion', 'fecha_termino'))
    or (p_tabla = 'solicitudes' and p_columna = 'fecha_solicitud')
  ) then
    raise exception 'No está permitido consultar esa fecha.';
  end if;

  select c.data_type
    into v_tipo
  from information_schema.columns c
  where c.table_schema = 'public'
    and c.table_name = p_tabla
    and c.column_name = p_columna;

  if v_tipo is distinct from 'timestamp with time zone' then
    raise exception 'Tipo no compatible en %.%: %.', p_tabla, p_columna, coalesce(v_tipo, 'no existe');
  end if;

  execute format(
    'select (%I at time zone ''America/Mexico_City'')::date from public.%I where id = $1',
    p_columna,
    p_tabla
  )
  into v_leida
  using p_id;

  return v_leida;
end;
$$;

create or replace function public.registrar_carta_presentacion(
  p_asignacion_id bigint,
  p_fecha date
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_estado text;
  v_autorizacion text;
  v_solicitud_id bigint;
begin
  if auth.uid() is null then
    raise exception 'Su sesión ha expirado. Inicie sesión nuevamente.';
  end if;

  if not exists (
    select 1
    from public.usuarios
    where id = auth.uid()
      and rol_id = 2
      and activo is true
  ) then
    raise exception 'No tiene permiso para registrar la carta de presentación.';
  end if;

  if p_fecha is null then
    raise exception 'Debe registrar la fecha de entrega de la carta de presentación.';
  end if;

  select estado, estado_prestacion, solicitud_id
    into v_autorizacion, v_estado, v_solicitud_id
  from public.asignaciones
  where id = p_asignacion_id
  for update;

  if not found then
    raise exception 'No se encontró la asignación.';
  end if;

  if v_autorizacion is distinct from 'Autorizada' then
    raise exception 'La asignación no está autorizada.';
  end if;

  if v_estado in ('Finalizada', 'Dada de baja') then
    raise exception 'El expediente está cerrado y no puede modificarse.';
  end if;

  if v_estado is distinct from 'Pendiente de activación' then
    raise exception 'Solo se puede registrar la carta cuando la prestación está pendiente de activación.';
  end if;

  if v_solicitud_id is null then
    raise exception 'La asignación no tiene una solicitud relacionada.';
  end if;

  perform 1
  from public.solicitudes
  where id = v_solicitud_id
  for update;

  if not found then
    raise exception 'No existe la solicitud relacionada.';
  end if;

  perform public.activar_asignacion(p_asignacion_id);

  select estado, estado_prestacion, solicitud_id
    into v_autorizacion, v_estado, v_solicitud_id
  from public.asignaciones
  where id = p_asignacion_id;

  if v_autorizacion is distinct from 'Autorizada' then
    raise exception 'La asignación no está autorizada.';
  end if;

  if v_estado is distinct from 'Activa' then
    raise exception 'La asignación no quedó en estado Activa.';
  end if;

  if v_solicitud_id is null then
    raise exception 'La asignación no tiene una solicitud relacionada.';
  end if;

  perform 1
  from public.solicitudes
  where id = v_solicitud_id;

  if not found then
    raise exception 'No existe la solicitud relacionada.';
  end if;

  perform public.fijar_fecha_calendario(
    'asignaciones',
    'fecha_activacion',
    p_asignacion_id,
    p_fecha
  );

  perform public.fijar_fecha_calendario(
    'solicitudes',
    'fecha_solicitud',
    v_solicitud_id,
    p_fecha
  );
end;
$$;

create or replace function public.exigir_horas_para_finalizar(
  p_asignacion_id bigint,
  p_solicitud_id bigint
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_requeridas numeric;
  v_acumuladas numeric;
begin
  if p_solicitud_id is null then
    raise exception 'La asignación no tiene una solicitud relacionada.';
  end if;

  select s.horas_requeridas
    into v_requeridas
  from public.solicitudes s
  where s.id = p_solicitud_id;

  if v_requeridas is null or v_requeridas <= 0 then
    raise exception 'No se puede finalizar la prestación porque la solicitud no tiene horas requeridas válidas.';
  end if;

  select coalesce(sum(periodo.horas), 0)
    into v_acumuladas
  from (
    select distinct on (r.anio, r.mes) r.horas
    from public.registro_horas r
    where r.asignacion_id = p_asignacion_id
    order by r.anio, r.mes, r.id desc
  ) periodo;

  if v_acumuladas < v_requeridas then
    raise exception 'No se puede finalizar la prestación porque las horas acumuladas no cubren las horas requeridas.';
  end if;
end;
$$;

create or replace function public.registrar_carta_terminacion(
  p_asignacion_id bigint,
  p_fecha date
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_estado text;
  v_autorizacion text;
  v_solicitud_id bigint;
  v_presentacion date;
  v_termino date;
begin
  if auth.uid() is null then
    raise exception 'Su sesión ha expirado. Inicie sesión nuevamente.';
  end if;

  if not exists (
    select 1
    from public.usuarios
    where id = auth.uid()
      and rol_id = 2
      and activo is true
  ) then
    raise exception 'No tiene permiso para registrar la carta de terminación.';
  end if;

  if p_fecha is null then
    raise exception 'Debe registrar la fecha de recepción de la carta de terminación.';
  end if;

  select estado, estado_prestacion, solicitud_id
    into v_autorizacion, v_estado, v_solicitud_id
  from public.asignaciones
  where id = p_asignacion_id
  for update;

  if not found then
    raise exception 'No se encontró la asignación.';
  end if;

  if v_autorizacion is distinct from 'Autorizada' then
    raise exception 'La asignación no está autorizada.';
  end if;

  if v_estado in ('Finalizada', 'Dada de baja') then
    raise exception 'El expediente está cerrado y no puede modificarse.';
  end if;

  if v_estado is distinct from 'Activa' then
    raise exception 'No se puede registrar la terminación sin la carta de presentación.';
  end if;

  if v_solicitud_id is null then
    raise exception 'La asignación no tiene una solicitud relacionada.';
  end if;

  v_presentacion := public.leer_fecha_calendario(
    'asignaciones',
    'fecha_activacion',
    p_asignacion_id
  );

  if v_presentacion is null then
    raise exception 'No se puede registrar la terminación sin la carta de presentación.';
  end if;

  if p_fecha < v_presentacion then
    raise exception 'La fecha de terminación no puede ser anterior a la fecha de presentación.';
  end if;

  perform public.exigir_horas_para_finalizar(p_asignacion_id, v_solicitud_id);

  perform public.finalizar_asignacion(p_asignacion_id);

  select estado, estado_prestacion
    into v_autorizacion, v_estado
  from public.asignaciones
  where id = p_asignacion_id;

  if v_autorizacion is distinct from 'Autorizada' then
    raise exception 'La asignación no está autorizada.';
  end if;

  if v_estado is distinct from 'Finalizada' then
    raise exception 'La asignación no quedó en estado Finalizada.';
  end if;

  v_termino := public.fijar_fecha_calendario(
    'asignaciones',
    'fecha_termino',
    p_asignacion_id,
    p_fecha
  );

  if v_termino is distinct from p_fecha then
    raise exception 'No se guardó la fecha de terminación capturada.';
  end if;
end;
$$;

revoke all on function public.fijar_fecha_calendario(text, text, bigint, date) from public;
revoke all on function public.leer_fecha_calendario(text, text, bigint) from public;
revoke all on function public.registrar_carta_presentacion(bigint, date) from public;
revoke all on function public.registrar_carta_terminacion(bigint, date) from public;

revoke all on function public.fijar_fecha_calendario(text, text, bigint, date) from anon, authenticated, service_role;
revoke all on function public.leer_fecha_calendario(text, text, bigint) from anon, authenticated, service_role;
revoke all on function public.registrar_carta_presentacion(bigint, date) from anon;
revoke all on function public.registrar_carta_terminacion(bigint, date) from anon;

grant execute on function public.registrar_carta_presentacion(bigint, date) to authenticated;
grant execute on function public.registrar_carta_terminacion(bigint, date) to authenticated;

revoke all on function public.exigir_horas_para_finalizar(bigint, bigint) from public, anon, authenticated, service_role;

-- La validación también cubre una llamada directa a finalizar_asignacion.
-- El trigger no escribe en asignaciones: solo lee horas y devuelve NEW,
-- así que no se vuelve a disparar.
create or replace function public.validar_horas_al_finalizar()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.estado_prestacion is distinct from 'Finalizada' then
    return new;
  end if;

  if old.estado_prestacion is not distinct from 'Finalizada' then
    return new;
  end if;

  perform public.exigir_horas_para_finalizar(new.id, new.solicitud_id);
  return new;
end;
$$;

drop trigger if exists zzz_validar_horas_al_finalizar on public.asignaciones;

create trigger zzz_validar_horas_al_finalizar
before update of estado_prestacion on public.asignaciones
for each row
execute function public.validar_horas_al_finalizar();

revoke all on function public.validar_horas_al_finalizar() from public, anon, authenticated, service_role;

-- anon no debe ejecutar las operaciones sensibles.
-- finalizar_asignacion tampoco queda disponible para authenticated:
-- RH termina por registrar_carta_terminacion, que sí conserva EXECUTE.
-- activar_asignacion se usa solo desde registrar_carta_presentacion.
-- dar_baja_asignacion sigue disponible para authenticated porque la pantalla la invoca.
do $$
declare
  v_firma regprocedure;
begin
  for v_firma in
    select p.oid::regprocedure
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in (
        'activar_asignacion',
        'finalizar_asignacion',
        'dar_baja_asignacion'
      )
  loop
    execute format('revoke all on function %s from public, anon', v_firma);
  end loop;

  for v_firma in
    select p.oid::regprocedure
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('activar_asignacion', 'finalizar_asignacion')
  loop
    execute format('revoke all on function %s from authenticated', v_firma);
  end loop;
end $$;
COMMIT;
