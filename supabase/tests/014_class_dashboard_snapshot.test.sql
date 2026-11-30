begin;
select plan(2);

select has_function(
  'public',
  'get_teacher_class_dashboard',
  array['uuid', 'integer', 'integer', 'text', 'text', 'text'],
  'combined class dashboard RPC exists'
);

select ok(
  not has_function_privilege('anon', 'public.get_teacher_class_dashboard(uuid, integer, integer, text, text, text)', 'EXECUTE'),
  'anonymous users cannot execute combined dashboard RPC'
);

select * from finish();
rollback;
