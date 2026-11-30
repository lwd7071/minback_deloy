-- Assistants are identities, while assignments of authority belong to classes.
create table public.teaching_assistants (
  id uuid primary key references auth.users(id) on delete cascade,
  email varchar(254) not null unique,
  display_name varchar(100) not null,
  created_at timestamptz not null default now()
);

create table public.class_teaching_assistants (
  class_section_id uuid not null references public.class_sections(id) on delete cascade,
  assistant_id uuid not null references public.teaching_assistants(id) on delete cascade,
  assigned_by uuid not null references public.teachers(id),
  created_at timestamptz not null default now(),
  primary key (class_section_id, assistant_id)
);
create index class_teaching_assistants_assistant_idx
  on public.class_teaching_assistants(assistant_id, class_section_id);

create function public.find_auth_user_by_email(target_email text)
returns uuid language sql stable security definer set search_path = '' as $$
  select id from auth.users where lower(email) = lower(target_email) limit 1;
$$;
revoke all on function public.find_auth_user_by_email(text) from public, anon, authenticated;
grant execute on function public.find_auth_user_by_email(text) to service_role;

alter table public.teaching_assistants enable row level security;
alter table public.class_teaching_assistants enable row level security;
revoke all on public.teaching_assistants, public.class_teaching_assistants from public, anon;
grant select on public.teaching_assistants, public.class_teaching_assistants to authenticated;
grant select, insert, update, delete on public.teaching_assistants, public.class_teaching_assistants to service_role;
create policy assistant_self_read on public.teaching_assistants
  for select to authenticated using (id = auth.uid());
create policy class_assistant_self_read on public.class_teaching_assistants
  for select to authenticated using (assistant_id = auth.uid());

-- A browser account cannot create its own teacher record. Teacher provisioning
-- must set app metadata from a trusted server; existing teacher rows are kept.
create or replace function public.handle_new_teacher()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.raw_app_meta_data ->> 'minback_role' = 'teacher' then
    insert into public.teachers(id, display_name)
    values (new.id, left(coalesce(nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''), split_part(new.email, '@', 1), 'Giảng viên'), 100))
    on conflict (id) do nothing;
  end if;
  return new;
end;
$$;
revoke execute on function public.handle_new_teacher() from public, anon, authenticated;

alter table public.evaluation_history
  drop constraint evaluation_history_changed_by_fkey,
  add constraint evaluation_history_changed_by_fkey
    foreign key (changed_by) references auth.users(id);

create function public.assists_class_section(target_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.class_teaching_assistants
    where class_section_id = target_id and assistant_id = auth.uid()
  );
$$;
revoke all on function public.assists_class_section(uuid) from public, anon;
grant execute on function public.assists_class_section(uuid) to authenticated;

create policy assistant_class_read on public.class_sections
  for select to authenticated using (public.assists_class_section(id));
create policy assistant_student_read on public.students
  for select to authenticated using (public.assists_class_section(class_section_id));
create policy assistant_assignment_read on public.assignments
  for select to authenticated using (public.assists_class_section(class_section_id));
create policy assistant_evaluation_read on public.evaluations
  for select to authenticated using (
    exists (select 1 from public.assignments a
      where a.id = assignment_id and public.assists_class_section(a.class_section_id))
  );
create policy assistant_evaluation_insert on public.evaluations
  for insert to authenticated with check (
    status in ('pending', 'graded')
    and exists (select 1 from public.assignments a
      where a.id = assignment_id and public.assists_class_section(a.class_section_id))
    and exists (select 1 from public.students s
      join public.assignments a on a.class_section_id = s.class_section_id
      where s.id = student_id and a.id = assignment_id)
  );
create policy assistant_evaluation_update on public.evaluations
  for update to authenticated
  using (status in ('pending', 'graded') and exists (
    select 1 from public.assignments a
    where a.id = assignment_id and public.assists_class_section(a.class_section_id)
  ))
  with check (status in ('pending', 'graded') and exists (
    select 1 from public.assignments a
    where a.id = assignment_id and public.assists_class_section(a.class_section_id)
  ));
create policy assistant_evaluation_history_read on public.evaluation_history
  for select to authenticated using (exists (
    select 1 from public.evaluations e
    join public.assignments a on a.id = e.assignment_id
    where e.id = evaluation_id and public.assists_class_section(a.class_section_id)
  ));
