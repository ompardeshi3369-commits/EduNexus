-- Read-only regression test of the live policy, using synthetic file metadata.
-- No accounts, profiles, files, or permissions are changed.
WITH policy AS (
  SELECT qual FROM pg_policies
  WHERE schemaname = 'storage' AND tablename = 'objects'
    AND policyname = 'resources_storage_read'
), cases(label, role_name, resource_division, profile_division, published, own_upload, bucket, expected) AS (
  VALUES
    ('student matching division', 'student', 'C', 'C', true, false, 'course-resources', true),
    ('student other division', 'student', 'C', 'B', true, false, 'course-resources', false),
    ('student without division', 'student', 'C', NULL, true, false, 'course-resources', false),
    ('student all divisions', 'student', 'ALL', NULL, true, false, 'course-resources', true),
    ('student unpublished file', 'student', 'ALL', 'C', false, false, 'course-resources', false),
    ('faculty published file', 'faculty', 'C', NULL, true, false, 'course-resources', true),
    ('faculty own pending upload', 'faculty', 'C', NULL, false, true, 'course-resources', true),
    ('faculty other pending upload', 'faculty', 'C', NULL, false, false, 'course-resources', false),
    ('admin published file', 'admin', 'C', NULL, true, false, 'course-resources', true),
    ('account without role', 'unapproved', 'ALL', 'C', true, false, 'course-resources', false),
    ('anonymous published file', 'anonymous', 'ALL', 'C', true, false, 'course-resources', false),
    ('different bucket', 'faculty', 'ALL', 'C', true, true, 'other-bucket', false)
), callers AS (
  SELECT cases.*, CASE
    WHEN role_name = 'anonymous' THEN ''
    WHEN role_name = 'unapproved' THEN '00000000-0000-4000-8000-000000000099'
    ELSE (SELECT user_id::text FROM public.user_roles WHERE role::text = role_name LIMIT 1)
  END AS caller FROM cases
), results AS (
  SELECT label, expected,
    query_to_xml(format(
      $query$
      WITH auth_context AS MATERIALIZED (
        SELECT set_config('request.jwt.claim.sub', %L, true),
               set_config('request.jwt.claims', %L, true)
      ), course_resources AS (
        SELECT %L::text AS file_path, %L::text AS division WHERE %L::boolean
      ), profiles AS (
        SELECT nullif(%L, '')::uuid AS id, %L::text AS division
      ), objects AS (
        SELECT %L::text AS bucket_id, %L::text AS name
      )
      SELECT coalesce((%s), false) AS allowed FROM objects CROSS JOIN auth_context
      $query$,
      caller, json_build_object('sub', nullif(caller, ''))::text,
      (CASE WHEN own_upload THEN caller ELSE '00000000-0000-4000-8000-000000000001' END) || '/resource/test.pdf',
      resource_division, published, caller, profile_division, bucket,
      (CASE WHEN own_upload THEN caller ELSE '00000000-0000-4000-8000-000000000001' END) || '/resource/test.pdf',
      policy.qual
    ), true, false, '') AS decision
  FROM callers CROSS JOIN policy
  WHERE caller IS NOT NULL
)
SELECT label, expected,
  ((xpath('/table/row/allowed/text()', decision))[1]::text)::boolean AS actual,
  ((xpath('/table/row/allowed/text()', decision))[1]::text)::boolean = expected AS passed
FROM results;