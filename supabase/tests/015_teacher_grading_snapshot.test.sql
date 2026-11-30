begin;
select plan(2);

select has_function(
  'public',
  'get_teacher_grading_snapshot',
  array['uuid', 'uuid', 'integer', 'integer', 'text'],
  'teacher grading snapshot RPC exists'
);

select ok(
  not has_function_privilege('anon', 'public.get_teacher_grading_snapshot(uuid, uuid, integer, integer, text)', 'EXECUTE'),
  'anonymous users cannot execute grading snapshot RPC'
);

select * from finish();
rollback;
