-- An administrator can let a chosen student account upload source materials for specific courses.
-- This is a per-course permission, not an app role: user_roles is unchanged.
-- Access needs BOTH an active enrolment and an active assignment, and every file waits for an
-- administrator's decision before any processing. Lecturer and administrator uploads are unchanged.
begin;

create table private.material_uploader_assignments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  offering_id uuid not null,
  assigned_by uuid references public.profiles(id) on delete set null,
  assigned_at timestamptz not null default now(),
  revoked_by uuid references public.profiles(id) on delete set null,
  revoked_at timestamptz,
  -- Deleting the enrolment (including account erasure) deletes the permission.
  foreign key (user_id, offering_id) references public.enrollments(user_id, offering_id) on delete cascade,
  check (revoked_at is null or revoked_at >= assigned_at)
);
create unique index material_uploader_active on private.material_uploader_assignments(user_id, offering_id)
  where revoked_at is null;
create index material_uploader_offering on private.material_uploader_assignments(offering_id)
  where revoked_at is null;
alter table private.material_uploader_assignments enable row level security;
revoke all on private.material_uploader_assignments from public, anon, authenticated;

-- Leaving a course ends the permission for good; enrolling again does not bring it back.
create function private.end_material_uploader_with_enrollment()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update private.material_uploader_assignments set revoked_at = now()
  where user_id = new.user_id and offering_id = new.offering_id and revoked_at is null;
  return new;
end;
$$;
create trigger enrollment_end_material_uploader after update of ended_at on public.enrollments
  for each row when (old.ended_at is null and new.ended_at is not null)
  execute function private.end_material_uploader_with_enrollment();

create function private.is_material_uploader(p_uid uuid, p_offering_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from private.material_uploader_assignments a
    join public.enrollments e on e.user_id = a.user_id and e.offering_id = a.offering_id and e.ended_at is null
    join public.course_offerings o on o.id = a.offering_id and o.status = 'published'
    join public.profiles p on p.id = a.user_id and p.deactivated_at is null
    where a.user_id = p_uid and a.offering_id = p_offering_id and a.revoked_at is null
  ) and not exists (select 1 from private.pending_registrations r where r.user_id = p_uid);
$$;

revoke all on function private.end_material_uploader_with_enrollment(), private.is_material_uploader(uuid, uuid)
  from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Administrator controls
-- ---------------------------------------------------------------------------
create function private.material_uploader_payload(p_user_id uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('user_id', p_user_id, 'courses', coalesce((
    select jsonb_agg(jsonb_build_object(
      'offering_id', o.id, 'code', c.code, 'title', c.title, 'assigned', a.id is not null
    ) order by c.code, o.id)
    from public.enrollments e
    join public.course_offerings o on o.id = e.offering_id and o.status = 'published'
    join public.courses c on c.id = o.course_id
    left join private.material_uploader_assignments a
      on a.user_id = e.user_id and a.offering_id = e.offering_id and a.revoked_at is null
    where e.user_id = p_user_id and e.ended_at is null
  ), '[]'::jsonb));
$$;
revoke all on function private.material_uploader_payload(uuid) from public, anon, authenticated;

create function public.admin_get_material_uploader_v1(p_user_id uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_admin();
  if not exists (select 1 from public.profiles where id = p_user_id) then
    perform private.raise_error('NOT_FOUND');
  end if;
  return private.envelope(private.material_uploader_payload(p_user_id));
end;
$$;

create function public.admin_set_material_uploader_v1(
  p_user_id uuid, p_offering_ids uuid[], p_expected_offering_ids uuid[], p_request_key uuid
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_actor uuid := private.require_admin();
  v_current uuid[];
  v_expected uuid[];
  v_wanted uuid[];
  v_replay uuid;
begin
  perform private.require_request_key(p_request_key);
  if p_offering_ids is null or p_expected_offering_ids is null or cardinality(p_offering_ids) > 100
    or array_position(p_offering_ids, null) is not null then
    perform private.raise_error('VALIDATION_FAILED');
  end if;
  -- Serialises concurrent changes to one account.
  perform 1 from public.profiles where id = p_user_id for update;
  if not found then perform private.raise_error('NOT_FOUND'); end if;

  select entity_id into v_replay from private.audit_log
  where actor_id = v_actor and action = 'set_material_uploader' and request_key = p_request_key;
  if found then
    if v_replay is distinct from p_user_id then
      perform private.raise_error('VALIDATION_FAILED', 'Request key already belongs to another account.');
    end if;
    return private.envelope(private.material_uploader_payload(p_user_id), p_request_key);
  end if;

  select coalesce(array_agg(distinct x order by x), '{}') into v_wanted from unnest(p_offering_ids) x;
  select coalesce(array_agg(distinct x order by x), '{}') into v_expected from unnest(p_expected_offering_ids) x;
  -- Compare with what the administrator could see: permissions on currently enrolled, published courses.
  select coalesce(array_agg(a.offering_id order by a.offering_id), '{}') into v_current
  from private.material_uploader_assignments a
  join public.enrollments e on e.user_id = a.user_id and e.offering_id = a.offering_id and e.ended_at is null
  join public.course_offerings o on o.id = a.offering_id and o.status = 'published'
  where a.user_id = p_user_id and a.revoked_at is null;
  if v_expected is distinct from v_current then perform private.raise_error('STALE_REVISION'); end if;

  if cardinality(v_wanted) > 0 and exists (
    select 1 from public.profiles where id = p_user_id and deactivated_at is not null
  ) then perform private.raise_error('INVALID_STATE', 'Reactivate this account first.'); end if;
  if exists (
    select 1 from unnest(v_wanted) x where not exists (
      select 1 from public.enrollments e
      join public.course_offerings o on o.id = e.offering_id and o.status = 'published'
      where e.user_id = p_user_id and e.offering_id = x and e.ended_at is null
    )
  ) then
    perform private.raise_error('VALIDATION_FAILED', 'Choose courses this account is taking.');
  end if;

  update private.material_uploader_assignments set revoked_at = now(), revoked_by = v_actor
  where user_id = p_user_id and revoked_at is null and not (offering_id = any(v_wanted));
  insert into private.material_uploader_assignments(user_id, offering_id, assigned_by)
  select p_user_id, x, v_actor from unnest(v_wanted) x
  on conflict (user_id, offering_id) where revoked_at is null do nothing;

  perform private.audit(v_actor, 'set_material_uploader', 'profile', p_user_id, p_request_key, null,
    jsonb_build_object('before', to_jsonb(v_current), 'after', to_jsonb(v_wanted)));
  return private.envelope(private.material_uploader_payload(p_user_id), p_request_key);
end;
$$;

create function public.admin_list_material_uploaders_v1()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_items jsonb;
begin
  perform private.require_admin();
  select coalesce(jsonb_agg(jsonb_build_object(
    'user_id', x.user_id, 'display_name', x.display_name, 'email', x.email, 'courses', x.courses
  ) order by x.display_name, x.user_id), '[]'::jsonb) into v_items
  from (
    select a.user_id, p.display_name, u.email, jsonb_agg(c.code order by c.code) as courses
    from private.material_uploader_assignments a
    join public.profiles p on p.id = a.user_id
    join auth.users u on u.id = a.user_id
    join public.course_offerings o on o.id = a.offering_id
    join public.courses c on c.id = o.course_id
    where a.revoked_at is null and private.is_material_uploader(a.user_id, a.offering_id)
    group by a.user_id, p.display_name, u.email
  ) x;
  return private.envelope(jsonb_build_object('items', v_items));
end;
$$;

-- ---------------------------------------------------------------------------
-- Uploading (assigned accounts only)
-- ---------------------------------------------------------------------------
alter table private.student_material_submissions
  add column new_topic_title text check (length(btrim(new_topic_title)) between 2 and 200);

-- For screens: never raises for an ordinary student, and resolves shared-course links to the
-- version of the course this student is actually taking.
create function public.get_my_material_upload_access_v1(p_offering_id uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := private.require_user(); v_offering public.course_offerings;
begin
  v_offering := private.require_offering_enrollment(v_uid, p_offering_id);
  return private.envelope(jsonb_build_object(
    'offering_id', v_offering.id,
    'allowed', private.is_material_uploader(v_uid, v_offering.id),
    'pending', (select count(*) from private.student_material_submissions
      where student_id = v_uid and status = 'pending'),
    'pending_limit', 5));
end;
$$;

create or replace function public.can_submit_student_material_v1(p_offering_id uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := private.require_user();
begin
  if not private.is_material_uploader(v_uid, p_offering_id) then
    perform private.raise_error('FORBIDDEN', 'An administrator has not given this account upload access for this course.');
  end if;
  if (select count(*) from private.student_material_submissions
      where student_id = v_uid and status = 'pending') >= 5 then
    perform private.raise_error('VALIDATION_FAILED', 'You already have five files waiting for approval.');
  end if;
  return private.envelope(jsonb_build_object('allowed', true));
end;
$$;

create or replace function public.register_student_material_upload_v1(
  p_student_id uuid, p_offering_id uuid, p_sha256 text, p_object_key text, p_mime_type text, p_bytes bigint
) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_material_uploader(p_student_id, p_offering_id) then
    perform private.raise_error('FORBIDDEN');
  end if;
  if p_sha256 is null or p_sha256 !~ '^[a-f0-9]{64}$'
    or p_object_key is null or p_object_key !~ '^course-materials/[a-f0-9]{64}\.(pdf|docx|pptx|txt|jpg|jpeg|png|webp)$'
    or p_object_key not like ('course-materials/' || p_sha256 || '.%')
    or p_bytes is null or p_bytes not between 1 and 52428800
    or p_mime_type is null or p_mime_type not in ('application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'text/plain', 'image/jpeg', 'image/png', 'image/webp')
  then perform private.raise_error('VALIDATION_FAILED'); end if;
  delete from private.student_material_upload_receipts where expires_at <= now();
  insert into private.student_material_upload_receipts(student_id, offering_id, sha256, object_key, mime_type, bytes)
  values (p_student_id, p_offering_id, p_sha256, p_object_key, p_mime_type, p_bytes)
  on conflict (student_id, offering_id, sha256) do update
    set object_key = excluded.object_key, mime_type = excluded.mime_type, bytes = excluded.bytes,
      expires_at = excluded.expires_at;
  return private.envelope(jsonb_build_object('registered', true));
end;
$$;

-- Both older signatures were already closed to every caller. The later one had also lost the
-- upload-receipt check, so remove them rather than leave something unsafe to re-grant.
drop function public.submit_student_material_v1(uuid, text, text, text, text, bigint, text);
drop function public.submit_student_material_v1(uuid, text, text, text, text, bigint, text, uuid, uuid, text);

create function public.submit_assigned_material_v1(
  p_offering_id uuid, p_filename text, p_sha256 text, p_object_key text,
  p_mime_type text, p_bytes bigint, p_notes text, p_module_id uuid, p_new_topic_title text
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_user();
  v_course uuid;
  v_topic text := nullif(btrim(p_new_topic_title), '');
  v_id uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended('student-material:' || v_uid::text, 0));
  perform public.can_submit_student_material_v1(p_offering_id);
  if p_filename is null or length(btrim(p_filename)) not between 1 and 240
    or length(coalesce(p_notes, '')) > 500 then
    perform private.raise_error('VALIDATION_FAILED');
  end if;
  if (p_module_id is null) = (v_topic is null) or length(v_topic) not between 2 and 200 then
    perform private.raise_error('VALIDATION_FAILED', 'Choose a topic or name a new one.');
  end if;
  select course_id into v_course from public.course_offerings where id = p_offering_id;
  if p_module_id is not null and not exists (
    select 1 from public.modules where id = p_module_id and course_id = v_course
  ) then perform private.raise_error('VALIDATION_FAILED', 'Choose a topic from this course.'); end if;

  -- Proof that this account really uploaded this exact file: only the upload server writes receipts.
  delete from private.student_material_upload_receipts
  where student_id = v_uid and offering_id = p_offering_id and sha256 = p_sha256
    and object_key = p_object_key and mime_type = p_mime_type and bytes = p_bytes and expires_at > now();
  if not found then
    perform private.raise_error('FORBIDDEN', 'Upload this file before submitting it.');
  end if;

  if exists (
    select 1 from private.student_material_submissions s
    join public.course_offerings o on o.id = s.offering_id
    where o.course_id = v_course and s.sha256 = p_sha256 and s.status in ('pending', 'approved')
  ) or exists (
    select 1 from private.course_materials where course_id = v_course and sha256 = p_sha256
  ) then
    perform private.raise_error('INVALID_STATE', 'This file has already been added to this course.');
  end if;

  insert into private.student_material_submissions
    (offering_id, student_id, filename, sha256, object_key, mime_type, bytes, notes, module_id, new_topic_title, ingestion_scope)
  values (p_offering_id, v_uid, btrim(p_filename), p_sha256, p_object_key, p_mime_type, p_bytes,
    btrim(coalesce(p_notes, '')), p_module_id, v_topic, 'topic')
  returning id into v_id;
  return private.envelope(jsonb_build_object('id', v_id, 'status', 'pending'));
end;
$$;

create or replace function public.list_student_materials_v1(p_offering_id uuid default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_user();
  v_admin boolean := private.user_is_admin(v_uid);
  v_items jsonb;
begin
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', s.id, 'offering_id', s.offering_id, 'course_code', c.code,
      'filename', s.filename, 'notes', s.notes, 'status', s.status,
      'topic', coalesce(m.title, s.new_topic_title), 'new_topic', s.new_topic_title is not null,
      'submitted_at', s.submitted_at, 'student_name', pr.display_name, 'mine', s.student_id = v_uid,
      'reviewer_note', s.reviewer_note, 'job_id', s.ingestion_job_id
    ) || case when v_admin then jsonb_build_object(
      'job_status', j.status, 'job_error', j.error,
      'proposed_outline', case when j.status = 'awaiting_outline' then j.proposed_outline end
    ) else '{}'::jsonb end order by s.submitted_at desc), '[]'::jsonb) into v_items
  from private.student_material_submissions s
  join public.course_offerings o on o.id = s.offering_id
  join public.courses c on c.id = o.course_id
  join public.profiles pr on pr.id = s.student_id
  left join public.modules m on m.id = s.module_id
  left join private.material_ingestion_jobs j on j.id = s.ingestion_job_id
  where (p_offering_id is null or s.offering_id = p_offering_id)
    and (s.student_id = v_uid or v_admin
      or private.can_manage_ingestion_for_offering(v_uid, s.offering_id));
  return private.envelope(jsonb_build_object('items', v_items));
end;
$$;

-- Only administrators approve or reject. Approval starts draft generation; publishing stays separate.
create or replace function public.review_student_material_v1(
  p_submission_id uuid, p_decision text, p_note text default ''
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_admin();
  v_item private.student_material_submissions;
  v_course uuid;
  v_position integer;
  v_job jsonb;
begin
  select * into v_item from private.student_material_submissions where id = p_submission_id for update;
  if not found then perform private.raise_error('NOT_FOUND'); end if;
  if v_item.status <> 'pending' then
    perform private.raise_error('INVALID_STATE', 'This file has already been reviewed.');
  end if;
  if p_decision is null or p_decision not in ('approved', 'rejected') or length(coalesce(p_note, '')) > 500 then
    perform private.raise_error('VALIDATION_FAILED');
  end if;
  if p_decision = 'approved' and v_item.student_id = v_uid then
    perform private.raise_error('FORBIDDEN', 'Another administrator must approve your own file.');
  end if;
  if p_decision = 'approved' then
    if v_item.new_topic_title is not null or v_item.module_id is null then
      -- New topics go after every existing topic and every topic still being generated.
      select course_id into v_course from public.course_offerings where id = v_item.offering_id;
      perform pg_advisory_xact_lock(hashtextextended('material-new-topic:' || v_course::text, 0));
      select 1 + greatest(
        coalesce((select max(position) from public.modules where course_id = v_course), 0),
        coalesce((select max(module_position) from private.material_ingestion_jobs
          where course_id = v_course and status in ('pending', 'processing', 'awaiting_outline')), 0)
      ) into v_position;
      v_job := public.create_material_ingestion_job_v1(
        v_item.offering_id, v_item.sha256, v_item.filename, v_item.object_key, v_item.bytes, v_item.mime_type,
        'new_module', coalesce(v_item.new_topic_title, v_item.filename), v_position, null,
        '{"standard":0.3,"worked_solution":0.3,"fill_in_gap":0.4}'::jsonb, false, gen_random_uuid(),
        'legacy', null, null, 'fork_from_published');
    else
      v_job := public.create_material_ingestion_job_v1(
        v_item.offering_id, v_item.sha256, v_item.filename, v_item.object_key, v_item.bytes, v_item.mime_type,
        'existing_module', null, null, null,
        '{"standard":0.3,"worked_solution":0.3,"fill_in_gap":0.4}'::jsonb, false, gen_random_uuid(),
        v_item.ingestion_scope, v_item.module_id, v_item.lesson_id, 'fork_from_published');
    end if;
  end if;
  update private.student_material_submissions
    set status = p_decision, reviewed_by = v_uid, reviewed_at = now(),
      reviewer_note = nullif(btrim(coalesce(p_note, '')), ''),
      ingestion_job_id = (v_job->>'job_id')::uuid
  where id = p_submission_id;
  perform private.audit(v_uid, 'review_student_material', 'student_material_submission', p_submission_id, null,
    nullif(btrim(coalesce(p_note, '')), ''), jsonb_build_object('decision', p_decision));
  return private.envelope(jsonb_build_object('id', p_submission_id, 'status', p_decision, 'job_id', v_job->>'job_id'));
end;
$$;

revoke all on function public.admin_get_material_uploader_v1(uuid),
  public.admin_set_material_uploader_v1(uuid, uuid[], uuid[], uuid),
  public.admin_list_material_uploaders_v1(),
  public.get_my_material_upload_access_v1(uuid),
  public.submit_assigned_material_v1(uuid, text, text, text, text, bigint, text, uuid, text)
  from public, anon;
grant execute on function public.admin_get_material_uploader_v1(uuid),
  public.admin_set_material_uploader_v1(uuid, uuid[], uuid[], uuid),
  public.admin_list_material_uploaders_v1(),
  public.get_my_material_upload_access_v1(uuid),
  public.submit_assigned_material_v1(uuid, text, text, text, text, bigint, text, uuid, text)
  to authenticated;

commit;
