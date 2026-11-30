create function public.assistant_bulk_save_drafts(p_assignment_id uuid, p_rows jsonb)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  class_id uuid;
  max_score numeric;
  item jsonb;
  target_student uuid;
  value_score numeric;
begin
  if auth.uid() is null or jsonb_typeof(p_rows) <> 'array'
    or jsonb_array_length(p_rows) not between 1 and 100 then
    raise exception using errcode = '22023', message = 'Invalid draft batch';
  end if;
  select a.class_section_id, a.max_score into class_id, max_score
  from public.assignments a
  join public.class_teaching_assistants ca on ca.class_section_id = a.class_section_id
  where a.id = p_assignment_id and ca.assistant_id = auth.uid()
  for update of a;
  if not found then
    raise exception using errcode = 'P0002', message = 'Assignment not found';
  end if;
  if (select count(distinct value->>'studentId') from jsonb_array_elements(p_rows))
      <> jsonb_array_length(p_rows) then
    raise exception using errcode = '23505', message = 'Duplicate Student';
  end if;
  for item in select value from jsonb_array_elements(p_rows) loop
    target_student := (item->>'studentId')::uuid;
    value_score := (item->>'score')::numeric;
    if not exists (select 1 from public.students s where s.id = target_student and s.class_section_id = class_id)
      or value_score is null or value_score < 0 or value_score > max_score
      or value_score * 10 <> trunc(value_score * 10)
      or length(coalesce(item->>'feedback', '')) > 5000
      or exists (select 1 from public.evaluations e
        where e.assignment_id = p_assignment_id and e.student_id = target_student and e.status = 'returned') then
      raise exception using errcode = '23514', message = 'Invalid or published Evaluation';
    end if;
  end loop;
  for item in select value from jsonb_array_elements(p_rows) loop
    insert into public.evaluations(student_id, assignment_id, score, feedback, status, criteria_scores)
    values ((item->>'studentId')::uuid, p_assignment_id, (item->>'score')::numeric,
      coalesce(item->>'feedback', ''), 'graded', nullif(item->'criteriaScores', 'null'::jsonb))
    on conflict (student_id, assignment_id) do update
      set score = excluded.score, feedback = excluded.feedback,
          status = 'graded', criteria_scores = excluded.criteria_scores;
  end loop;
  return jsonb_array_length(p_rows);
end;
$$;
revoke all on function public.assistant_bulk_save_drafts(uuid, jsonb) from public, anon;
grant execute on function public.assistant_bulk_save_drafts(uuid, jsonb) to authenticated;
