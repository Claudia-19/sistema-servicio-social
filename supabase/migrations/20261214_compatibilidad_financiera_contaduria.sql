-- Vínculo profesional entre Ingeniería Financiera y Licenciatura en Contaduría.
-- Conserva las reglas ya auditadas de generar_propuesta_asignacion.
-- No crea un trigger sobre asignaciones.
-- No modifica solicitudes, asignaciones, carreras ni claves.
-- NO EJECUTAR en Supabase de producción sin autorización.

create or replace function public.clave_carrera(p_texto text)
returns text
language plpgsql
immutable
as $$
declare
  v text := lower(trim(coalesce(p_texto, '')));
  prefijos text[] := array[
    'tecnico superior universitario en',
    'tecnico superior universitario',
    'tecnico en',
    'tecnico',
    'licenciatura en',
    'licenciatura',
    'lic en',
    'lic',
    'ingenieria en',
    'ingenieria de',
    'ingenieria',
    'ing en',
    'ing de',
    'ing',
    'tsu en',
    'tsu'
  ];
  prefijo text;
  cambio boolean := true;
begin
  v := translate(
    v,
    'áéíóúüñàèìòùäëïöâêîôû',
    'aeiouunaeiouaeioaeiou'
  );
  v := replace(v, '.', ' ');
  v := regexp_replace(v, '\s+', ' ', 'g');
  v := trim(v);

  while cambio and v <> '' loop
    cambio := false;
    foreach prefijo in array prefijos loop
      if v = prefijo or left(v, length(prefijo) + 1) = prefijo || ' ' then
        v := trim(substr(v, length(prefijo) + 1));
        cambio := true;
        exit;
      end if;
    end loop;
  end loop;

  return v;
end;
$$;

-- Solo el vínculo puntual. No usa familia profesional ni acepta
-- cualquier nombre que empiece por "contaduria".
create or replace function public.carreras_son_compatibles(
  p_carrera_alumno text,
  p_perfil_vacante text
)
returns boolean
language plpgsql
immutable
as $$
declare
  v_alumno text := public.clave_carrera(p_carrera_alumno);
  v_vacante text := public.clave_carrera(p_perfil_vacante);
begin
  if v_alumno = '' or v_vacante = '' or v_alumno = v_vacante then
    return false;
  end if;

  return (v_alumno = 'financiera' and v_vacante = 'contaduria')
      or (v_vacante = 'financiera' and v_alumno = 'contaduria');
end;
$$;

do $guard$
declare
  src text;
begin
  select pg_get_functiondef(p.oid)
    into src
  from pg_proc as p
  join pg_namespace as n on n.oid = p.pronamespace
  where n.nspname = 'public'
    and p.proname = 'generar_propuesta_asignacion'
    and pg_get_function_identity_arguments(p.oid) = 'p_solicitud_id bigint';

  if src is null then
    raise exception 'No existe public.generar_propuesta_asignacion(bigint). La migración se detiene.';
  end if;

  if position('n.estado = ''Disponible''' in src) = 0
     or position('n.vacantes_disponibles > 0' in src) = 0
     or position('lower(trim(n.carrera)) = lower(trim(v_carrera))' in src) = 0
     or position('Aceptada' in src) = 0
     or position('Pendiente' in src) = 0
     or position('Autorizada' in src) = 0
     or position('horario_propuesto' in src) = 0
  then
    raise exception 'generar_propuesta_asignacion no coincide con la versión auditada. No se reemplaza.';
  end if;

  if src ~* 'horario_propuesto\s*='
     or src ~* 'n\.horario'
     or src ~* 'v_horario\s*='
     or src ~* 'v_horario\s*<>'
  then
    raise exception 'La función vigente compara horario. No se reemplaza para conservar ese filtro.';
  end if;
end
$guard$;

create or replace function public.generar_propuesta_asignacion(p_solicitud_id bigint)
returns bigint
language plpgsql
security definer
set search_path to 'public'
as $$
declare
    v_asignacion_id bigint;
    v_necesidad_id bigint;
    v_carrera text;
    v_horario text;
    v_estado text;
begin
    select
        carrera,
        horario_propuesto,
        estado
    into
        v_carrera,
        v_horario,
        v_estado
    from public.solicitudes
    where id = p_solicitud_id;

    if v_estado <> 'Aceptada' then
        raise exception 'La solicitud todavía no está aceptada por RH';
    end if;

    select n.id
    into v_necesidad_id
    from public.necesidades n
    where n.estado = 'Disponible'
      and n.vacantes_disponibles > 0
      and (
        lower(trim(n.carrera)) = lower(trim(v_carrera))
        or public.carreras_son_compatibles(
          v_carrera,
          case
            when n.carrera = 'Otra' then coalesce(n.carrera_otra, '')
            else coalesce(n.carrera, '')
          end
        )
      )
    order by n.created_at asc
    limit 1;

    if v_necesidad_id is null then
        raise exception 'No se encontró una vacante compatible para esta solicitud';
    end if;

    if exists (
        select 1
        from public.asignaciones
        where solicitud_id = p_solicitud_id
        and estado in ('Pendiente', 'Autorizada')
    ) then
        raise exception 'Esta solicitud ya tiene una asignación activa';
    end if;

    insert into public.asignaciones (
        solicitud_id,
        necesidad_id,
        estado
    )
    values (
        p_solicitud_id,
        v_necesidad_id,
        'Pendiente'
    )
    returning id into v_asignacion_id;

    return v_asignacion_id;
end;
$$;
