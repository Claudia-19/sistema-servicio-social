-- Una propuesta creada como "Otra vacante" no tiene necesidad_id.
-- El primer cambio de vacante debe quedar en el historial sin inventar
-- una vacante de catálogo anterior. No autoriza la propuesta.
ALTER TABLE public.historial_cambios_asignacion
  ALTER COLUMN necesidad_anterior_id DROP NOT NULL;
