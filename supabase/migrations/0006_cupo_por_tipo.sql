-- PowerFit — 0006: cupo predeterminado por tipo de clase
-- El administrador define cuántos puestos tiene cada disciplina (p. ej. ciclismo = 70)
-- desde la app; las clases nuevas usan ese valor y puede aplicarse a las futuras.

alter table public.class_types
  add column if not exists default_capacity integer not null default 16;

alter table public.class_types drop constraint if exists class_types_default_capacity_range;
alter table public.class_types
  add constraint class_types_default_capacity_range check (default_capacity between 1 and 500);

-- Valores iniciales = los que ya usaba el horario base (se pueden cambiar en la app).
update public.class_types set default_capacity = 16 where id = 'ciclismo';
update public.class_types set default_capacity = 12 where id = 'baloterapia';
