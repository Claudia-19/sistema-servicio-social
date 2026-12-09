-- Alertas de captura mensual para RH.
-- No modifica solicitudes, asignaciones, registro_horas ni expedientes.
-- No reemplaza activar_asignacion, finalizar_asignacion ni dar_baja_asignacion.
-- No rellena horas ni fechas históricas.
--
-- Recupera todos los meses ya revisables, desde el mes de activación
-- hasta el último mes cuyo día 15 de revisión ya ocurrió.
-- Del día 15 en adelante ese límite es el mes anterior.
-- Del día 1 al 14 es el mes anterior a ese.
-- No inserta meses futuros ni meses en los que la prestación no estaba obligada.
-- Ejecutarla otra vez no duplica la alerta del mismo estudiante y periodo.
-- Cuando RH captura las horas, la alerta deja de mostrarse porque la
-- pantalla comprueba registro_horas; el registro mensual no se altera.
--
-- Programación automática:
-- 1. Habilitar la extensión pg_cron en el proyecto de Supabase de pruebas.
-- 2. Aplicar esta migración. Si pg_cron ya está disponible, queda el
--    trabajo "revision-captura-horas" todos los días a las 21:00 UTC
--    (15:00 America/Mexico_City). La función ignora los días 1 a 14.
-- 3. Si pg_cron no está habilitado, después de habilitarlo ejecutar:
--      select cron.schedule(
--        'revision-captura-horas',
--        '0 21 * * *',
--        $$select public.generar_alertas_captura_horas();$$
--      );
-- 4. Alternativa sin pg_cron: definir CRON_SECRET y llamar cada día
--    GET /api/cron/alertas-captura
--    con el encabezado Authorization: Bearer <CRON_SECRET>.
-- No aplicar esta migración en producción desde este cambio.

create table if not exists public.alertas_captura_horas (
  id bigint generated always as identity primary key,
  asignacion_id bigint not null references public.asignaciones (id) on delete cascade,
  anio integer not null,
  mes integer not null,
  created_at timestamptz not null default now(),
  constraint alertas_captura_horas_periodo_chk
    check (mes between 1 and 12 and anio between 2000 and 2100),
  constraint alertas_captura_horas_unica
    unique (asignacion_id, anio, mes)
);

comment on table public.alertas_captura_horas is
  'Revisión del día 15. Una fila por asignación y periodo. No guarda horas ni cambia estados.';

alter table public.alertas_captura_horas enable row level security;

drop policy if exists alertas_captura_consulta on public.alertas_captura_horas;

create policy alertas_captura_consulta
on public.alertas_captura_horas
for select
to authenticated
using (
  exists (
    select 1
    from public.usuarios
    where id = auth.uid()
      and activo is true
      and rol_id in (2, 4)
  )
);

revoke all on table public.alertas_captura_horas from public, anon, authenticated;
grant select on table public.alertas_captura_horas to authenticated;

create or replace function public.generar_alertas_captura_horas(
  p_hoy date default null
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hoy date;
  v_limite date;
  v_insertadas integer;
begin
  v_hoy := coalesce(
    p_hoy,
    (now() at time zone 'America/Mexico_City')::date
  );

  if extract(day from v_hoy) >= 15 then
    v_limite := (date_trunc('month', v_hoy::timestamp) - interval '1 month')::date;
  else
    v_limite := (date_trunc('month', v_hoy::timestamp) - interval '2 month')::date;
  end if;

  insert into public.alertas_captura_horas (asignacion_id, anio, mes)
  select
    a.id,
    extract(year from periodo.inicio)::integer,
    extract(month from periodo.inicio)::integer
  from public.asignaciones a
  join lateral (
    select
      serie.mes::date as inicio,
      (serie.mes + interval '1 month' - interval '1 day')::date as fin
    from generate_series(
      date_trunc(
        'month',
        (a.fecha_activacion at time zone 'America/Mexico_City')
      )::date,
      v_limite,
      interval '1 month'
    ) as serie(mes)
  ) periodo on true
  where a.estado = 'Autorizada'
    and a.estado_prestacion in ('Activa', 'Finalizada', 'Dada de baja')
    and a.fecha_activacion is not null
    and (a.fecha_activacion at time zone 'America/Mexico_City')::date <= periodo.fin
    and (
      a.estado_prestacion = 'Activa'
      or (
        a.estado_prestacion = 'Finalizada'
        and a.fecha_termino is not null
        and (a.fecha_termino at time zone 'America/Mexico_City')::date >= periodo.inicio
      )
      or (
        a.estado_prestacion = 'Dada de baja'
        and a.fecha_baja is not null
        and (a.fecha_baja at time zone 'America/Mexico_City')::date >= periodo.inicio
      )
    )
    and not exists (
      select 1
      from public.registro_horas r
      where r.asignacion_id = a.id
        and r.anio = extract(year from periodo.inicio)::integer
        and r.mes = extract(month from periodo.inicio)::integer
    )
  on conflict (asignacion_id, anio, mes) do nothing;

  get diagnostics v_insertadas = row_count;
  return v_insertadas;
end;
$$;

revoke all on function public.generar_alertas_captura_horas(date) from public, anon, authenticated;
grant execute on function public.generar_alertas_captura_horas(date) to service_role;

do $programar$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    if not exists (
      select 1
      from cron.job
      where jobname = 'revision-captura-horas'
    ) then
      perform cron.schedule(
        'revision-captura-horas',
        '0 21 * * *',
        $trabajo$select public.generar_alertas_captura_horas();$trabajo$
      );
    end if;
  else
    raise notice
      'pg_cron no está habilitado. La función quedó creada y la programación queda pendiente.';
  end if;
exception
  when undefined_table or insufficient_privilege or invalid_schema_name then
    raise notice 'No se pudo programar pg_cron: %', sqlerrm;
end
$programar$;
