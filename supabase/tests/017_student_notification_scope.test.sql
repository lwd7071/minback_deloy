begin;
select plan(6);

select has_function(
  'public',
  'list_student_notifications',
  array['uuid', 'uuid', 'integer', 'integer', 'boolean'],
  'scoped student notification list RPC exists'
);

select has_function(
  'public',
  'mark_student_notification_read',
  array['uuid', 'uuid', 'uuid'],
  'scoped student notification mutation RPC exists'
);

select ok(
  not has_function_privilege('authenticated', 'public.list_student_notifications(uuid, uuid, integer, integer, boolean)', 'EXECUTE'),
  'authenticated browser users cannot execute private notification list RPC'
);

select ok(
  not has_function_privilege('authenticated', 'public.mark_student_notification_read(uuid, uuid, uuid)', 'EXECUTE'),
  'authenticated browser users cannot execute private notification mutation RPC'
);

select ok(
  has_function_privilege('service_role', 'public.list_student_notifications(uuid, uuid, integer, integer, boolean)', 'EXECUTE'),
  'only the server service role can execute notification list RPC'
);

select ok(
  has_function_privilege('service_role', 'public.mark_student_notification_read(uuid, uuid, uuid)', 'EXECUTE'),
  'only the server service role can execute notification mutation RPC'
);

select * from finish();
rollback;
