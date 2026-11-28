-- WeMeet: descripción de la reunión y edición de la reunión (solo si nadie ha respondido).
-- Se pega tal cual en el SQL Editor de Supabase, después de 20261030120000_organizador.sql.
-- Se puede correr más de una vez.

alter table events
  add column if not exists description text
  check (description is null or char_length(btrim(description)) <= 200);

-- Edita la reunión y reemplaza sus horarios bloqueados, en un solo paso.
-- Devuelve: 'ok', 'not_found', 'closed' (ya se concretó el horario) o 'has_responses' (alguien ya respondió).
-- p_blocked: [{"days": ["2026-11-03"], "start": "13:00", "end": "14:00"}].
create or replace function update_event(
  p_event       uuid,
  p_title       text,
  p_description text,
  p_timezone    text,
  p_days        date[],
  p_start       time,
  p_end         time,
  p_slot        smallint,
  p_max_key     smallint,
  p_blocked     jsonb
) returns text language plpgsql as $$
declare
  v_status text;
begin
  -- Bloquea la fila de la reunión mientras se edita: si alguien responde justo ahora, espera a que termine.
  select status into v_status from events where id = p_event for update;
  if not found then return 'not_found'; end if;
  if v_status <> 'open' then return 'closed'; end if;
  if exists (select 1 from participants where event_id = p_event) then return 'has_responses'; end if;

  update events
  set title        = p_title,
      description  = nullif(btrim(p_description), ''),
      timezone     = p_timezone,
      days         = p_days,
      start_time   = p_start,
      end_time     = p_end,
      slot_minutes = p_slot,
      max_key      = p_max_key
  where id = p_event;

  delete from blocked_ranges where event_id = p_event;
  insert into blocked_ranges (event_id, days, start_time, end_time)
  select p_event,
         array(select jsonb_array_elements_text(b -> 'days'))::date[],
         (b ->> 'start')::time,
         (b ->> 'end')::time
  from jsonb_array_elements(coalesce(p_blocked, '[]'::jsonb)) as b;

  return 'ok';
end $$;

revoke execute on function update_event(uuid, text, text, text, date[], time, time, smallint, smallint, jsonb) from public, anon, authenticated;

notify pgrst, 'reload schema';
