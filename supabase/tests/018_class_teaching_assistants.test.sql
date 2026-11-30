begin;
select plan(15);

insert into auth.users(id, email, raw_app_meta_data) values
  ('a0000000-0000-0000-0000-000000000001', 'teacher-one@example.test', '{"minback_role":"teacher"}'),
  ('a0000000-0000-0000-0000-000000000002', 'teacher-two@example.test', '{"minback_role":"teacher"}'),
  ('a0000000-0000-0000-0000-000000000003', 'assistant@example.test', '{}');
select is((select count(*)::integer from public.teachers where id = 'a0000000-0000-0000-0000-000000000003'), 0,
  'assistant auth user does not become a teacher');
insert into public.teaching_assistants(id, email, display_name) values
  ('a0000000-0000-0000-0000-000000000003', 'assistant@example.test', 'Assistant');
insert into public.class_sections(id, code, name, teacher_id) values
  ('b0000000-0000-0000-0000-000000000001', 'TA_A', 'A', 'a0000000-0000-0000-0000-000000000001'),
  ('b0000000-0000-0000-0000-000000000002', 'TA_B', 'B', 'a0000000-0000-0000-0000-000000000002'),
  ('b0000000-0000-0000-0000-000000000003', 'TA_PRIVATE', 'Private', 'a0000000-0000-0000-0000-000000000002');
insert into public.class_teaching_assistants(class_section_id, assistant_id, assigned_by) values
  ('b0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000001'),
  ('b0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000002');
insert into public.students(id, class_section_id, mssv, full_name, nickname, pin_hash) values
  ('c0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001', 'S1', 'Student 1', 's1', 'hash'),
  ('c0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000002', 'S2', 'Student 2', 's2', 'hash'),
  ('c0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000003', 'S3', 'Student 3', 's3', 'hash');
insert into public.assignments(id, class_section_id, title, assigned_date, due_date, status) values
  ('d0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001', 'A1', current_date, current_date, 'published'),
  ('d0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000002', 'A2', current_date, current_date, 'published'),
  ('d0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000003', 'A3', current_date, current_date, 'published');
insert into public.evaluations(id, student_id, assignment_id, score, status) values
  ('e0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000001', 7, 'graded'),
  ('e0000000-0000-0000-0000-000000000002', 'c0000000-0000-0000-0000-000000000002', 'd0000000-0000-0000-0000-000000000002', 8, 'returned');

set local role authenticated;
set local request.jwt.claim.sub = 'a0000000-0000-0000-0000-000000000003';
select is((select array_agg(code order by code) from public.class_sections), array['TA_A','TA_B']::varchar[],
  'assistant sees assigned classes from two teachers only');
select is((select count(*)::integer from public.students), 2, 'assistant sees students in assigned classes only');
select is((select count(*)::integer from public.assignments), 2, 'assistant sees assignments in assigned classes only');
select lives_ok($$update public.evaluations set score = 9 where id = 'e0000000-0000-0000-0000-000000000001'$$,
  'assistant edits a draft');
select throws_ok($$update public.evaluations set status = 'returned' where id = 'e0000000-0000-0000-0000-000000000001'$$,
  '42501', 'new row violates row-level security policy for table "evaluations"', 'assistant cannot publish');
select is((select score from public.evaluations where id = 'e0000000-0000-0000-0000-000000000002'), 8::numeric,
  'assistant can read a published result');
select lives_ok($$update public.evaluations set score = 5 where id = 'e0000000-0000-0000-0000-000000000002'$$,
  'published result is hidden from assistant updates');
select is((select score from public.evaluations where id = 'e0000000-0000-0000-0000-000000000002'), 8::numeric,
  'published result remains unchanged');
select lives_ok($$select public.assistant_bulk_save_drafts(
  'd0000000-0000-0000-0000-000000000001',
  '[{"studentId":"c0000000-0000-0000-0000-000000000001","score":8,"feedback":"bulk draft"}]'::jsonb
)$$, 'assistant can atomically save a draft batch');
select throws_ok($$select public.assistant_bulk_save_drafts(
  'd0000000-0000-0000-0000-000000000001',
  '[{"studentId":"c0000000-0000-0000-0000-000000000001","score":6,"feedback":"valid row"},{"studentId":"c0000000-0000-0000-0000-000000000002","score":5,"feedback":"wrong class"}]'::jsonb
)$$, '23514', 'Invalid or published Evaluation', 'invalid row rejects the complete batch');
select is((select score from public.evaluations where id = 'e0000000-0000-0000-0000-000000000001'), 8::numeric,
  'rejected batch leaves the previously saved draft unchanged');
select throws_ok($$select public.assistant_bulk_save_drafts(
  'd0000000-0000-0000-0000-000000000002',
  '[{"studentId":"c0000000-0000-0000-0000-000000000002","score":5,"feedback":"forbidden"}]'::jsonb
)$$, '23514', 'Invalid or published Evaluation', 'assistant cannot bulk-edit a published result');
reset role;
delete from public.class_teaching_assistants where class_section_id = 'b0000000-0000-0000-0000-000000000001';
set local role authenticated;
select is((select array_agg(code order by code) from public.class_sections), array['TA_B']::varchar[],
  'revocation takes effect on the next statement');
select throws_ok($$select public.assistant_bulk_save_drafts(
  'd0000000-0000-0000-0000-000000000001',
  '[{"studentId":"c0000000-0000-0000-0000-000000000001","score":7}]'::jsonb
)$$, 'P0002', 'Assignment not found', 'revoked assistant cannot use bulk RPC');
select * from finish();
rollback;
