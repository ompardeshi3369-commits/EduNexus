-- =====================================================================
-- EduNexus: Complete Supabase Database Schema Initialization
-- Run this in your Supabase SQL Editor (https://supabase.com/dashboard/project/_/sql)
-- =====================================================================

-- 1. Create Role Enum
DO $$ BEGIN
  CREATE TYPE public.app_role AS ENUM ('student', 'faculty', 'admin');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- 2. Profiles Table
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  roll_no text,
  department text,
  program text,
  division text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT profiles_division_check CHECK (division IS NULL OR division IN ('A', 'B', 'C', 'D'))
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
GRANT SELECT, UPDATE, INSERT ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;

DROP POLICY IF EXISTS profiles_read_all ON public.profiles;
CREATE POLICY profiles_read_all ON public.profiles FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS profiles_update_own ON public.profiles;
CREATE POLICY profiles_update_own ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS profiles_insert_own ON public.profiles;
CREATE POLICY profiles_insert_own ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

-- 3. User Roles Table
CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL DEFAULT 'student'::public.app_role,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT user_roles_user_role_key UNIQUE (user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;

DROP POLICY IF EXISTS user_roles_read_own ON public.user_roles;
CREATE POLICY user_roles_read_own ON public.user_roles FOR SELECT TO authenticated USING (true);

-- 4. Helper Function: has_role
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role::public.app_role
  );
$$;

GRANT EXECUTE ON FUNCTION public.has_role(uuid, text) TO authenticated, anon;

-- 5. Profile Details Table
CREATE TABLE IF NOT EXISTS public.profile_details (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.profile_details ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE ON public.profile_details TO authenticated;
GRANT ALL ON public.profile_details TO service_role;

DROP POLICY IF EXISTS details_select_own ON public.profile_details;
CREATE POLICY details_select_own ON public.profile_details FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS details_insert_own ON public.profile_details;
CREATE POLICY details_insert_own ON public.profile_details FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS details_update_own ON public.profile_details;
CREATE POLICY details_update_own ON public.profile_details FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 6. Staff Invitations Table & Admin Functions
CREATE TABLE IF NOT EXISTS public.staff_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  role public.app_role NOT NULL,
  code_hash text NOT NULL UNIQUE,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT now() + interval '7 days',
  used_at timestamptz,
  revoked_at timestamptz
);

ALTER TABLE public.staff_invitations ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.staff_invitations TO authenticated;
GRANT ALL ON public.staff_invitations TO service_role;

DROP POLICY IF EXISTS invitations_read ON public.staff_invitations;
CREATE POLICY invitations_read ON public.staff_invitations FOR SELECT TO authenticated USING (true);

-- Functions for staff invitations & role management:
CREATE OR REPLACE FUNCTION public.create_staff_invitation(
  target_email text,
  target_role public.app_role,
  invite_code text
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  new_id uuid;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Admin access required';
  END IF;
  IF target_role NOT IN ('admin','faculty') OR length(invite_code) < 10 OR target_email NOT LIKE '%@%' THEN
    RAISE EXCEPTION 'Invalid invitation';
  END IF;
  INSERT INTO public.staff_invitations(email, role, code_hash, created_by)
  VALUES(lower(trim(target_email)), target_role, encode(sha256(convert_to(invite_code, 'UTF8')), 'hex'), auth.uid())
  RETURNING id INTO new_id;
  RETURN new_id;
END $$;

GRANT EXECUTE ON FUNCTION public.create_staff_invitation(text, public.app_role, text) TO authenticated, anon;

CREATE OR REPLACE FUNCTION public.revoke_staff_invitation(invitation_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Admin access required';
  END IF;
  UPDATE public.staff_invitations SET revoked_at = now() WHERE id = invitation_id AND used_at IS NULL;
END $$;

GRANT EXECUTE ON FUNCTION public.revoke_staff_invitation(uuid) TO authenticated, anon;

CREATE OR REPLACE FUNCTION public.manage_staff_role(target_user uuid, target_role public.app_role)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Admin access required';
  END IF;
  DELETE FROM public.user_roles WHERE user_id = target_user;
  INSERT INTO public.user_roles(user_id, role) VALUES (target_user, target_role);
END $$;

GRANT EXECUTE ON FUNCTION public.manage_staff_role(uuid, public.app_role) TO authenticated, anon;

-- 7. Trigger on New Auth User
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  requested_role text;
  user_email text;
BEGIN
  user_email := lower(coalesce(new.email, ''));
  requested_role := lower(coalesce(new.raw_user_meta_data->>'role', 'student'));

  -- ompardeshi3369@gmail.com is exclusively admin
  IF user_email = 'ompardeshi3369@gmail.com' THEN
    requested_role := 'admin';
  END IF;

  INSERT INTO public.profiles (id, full_name, email, roll_no, department)
  VALUES (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    coalesce(new.email, ''),
    new.raw_user_meta_data->>'roll_no',
    new.raw_user_meta_data->>'department'
  )
  ON CONFLICT (id) DO UPDATE SET
    full_name = coalesce(nullif(EXCLUDED.full_name, ''), public.profiles.full_name),
    email = EXCLUDED.email;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (
    new.id,
    CASE 
      WHEN user_email = 'ompardeshi3369@gmail.com' THEN 'admin'::public.app_role
      WHEN requested_role IN ('faculty', 'admin') THEN requested_role::public.app_role 
      ELSE 'student'::public.app_role 
    END
  )
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN new;
END $$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 8. Notices Table
CREATE TABLE IF NOT EXISTS public.notices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL DEFAULT auth.uid(),
  author_name text NOT NULL DEFAULT '',
  title text NOT NULL,
  body text NOT NULL DEFAULT '',
  audience text NOT NULL DEFAULT 'ALL',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT notices_audience_chk CHECK (audience IN ('ALL','A','B','C','D')),
  CONSTRAINT notices_title_len CHECK (length(btrim(title)) BETWEEN 1 AND 200)
);

ALTER TABLE public.notices ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, DELETE ON public.notices TO authenticated;
GRANT ALL ON public.notices TO service_role;

DROP POLICY IF EXISTS notices_read ON public.notices;
CREATE POLICY notices_read ON public.notices FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS notices_insert ON public.notices;
CREATE POLICY notices_insert ON public.notices FOR INSERT TO authenticated WITH CHECK (true);

-- 9. Course Resources (Resource Sharing)
CREATE TABLE IF NOT EXISTS public.course_resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  faculty_id uuid NOT NULL,
  faculty_name text NOT NULL DEFAULT '',
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  subject text NOT NULL,
  division text NOT NULL DEFAULT 'ALL',
  file_name text NOT NULL,
  file_path text NOT NULL,
  mime_type text NOT NULL DEFAULT 'application/octet-stream',
  file_size bigint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.course_resources ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.course_resources TO authenticated;
GRANT ALL ON public.course_resources TO service_role;

DROP POLICY IF EXISTS resources_all ON public.course_resources;
DROP POLICY IF EXISTS resources_read ON public.course_resources;
DROP POLICY IF EXISTS resources_insert ON public.course_resources;
CREATE POLICY resources_all ON public.course_resources FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- 10. Faculty Courses
CREATE TABLE IF NOT EXISTS public.faculty_courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  faculty_id uuid NOT NULL,
  subject text NOT NULL,
  course_code text NOT NULL DEFAULT '',
  year text NOT NULL DEFAULT '',
  division text NOT NULL DEFAULT '',
  batch text NOT NULL DEFAULT '',
  load_type text NOT NULL DEFAULT 'Theory',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.faculty_courses ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.faculty_courses TO authenticated;
GRANT ALL ON public.faculty_courses TO service_role;

DROP POLICY IF EXISTS courses_owner_all ON public.faculty_courses;
DROP POLICY IF EXISTS courses_all ON public.faculty_courses;
DROP POLICY IF EXISTS courses_read ON public.faculty_courses;
CREATE POLICY courses_all ON public.faculty_courses FOR ALL TO authenticated 
USING (true)
WITH CHECK (true);

-- 11. Course Plan Sessions
CREATE TABLE IF NOT EXISTS public.course_plan_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL,
  faculty_id uuid NOT NULL,
  plan_date date NOT NULL,
  topic text NOT NULL,
  conducted boolean NOT NULL DEFAULT false,
  taught_notes text NOT NULL DEFAULT '',
  unit text NOT NULL DEFAULT '',
  teaching_method text NOT NULL DEFAULT 'Chalk and board presentation',
  course_outcome text NOT NULL DEFAULT '',
  reading_material text NOT NULL DEFAULT '',
  resource_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.course_plan_sessions ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.course_plan_sessions TO authenticated;
GRANT ALL ON public.course_plan_sessions TO service_role;

DROP POLICY IF EXISTS sessions_owner_all ON public.course_plan_sessions;
DROP POLICY IF EXISTS sessions_all ON public.course_plan_sessions;
DROP POLICY IF EXISTS sessions_read ON public.course_plan_sessions;
CREATE POLICY sessions_all ON public.course_plan_sessions FOR ALL TO authenticated 
USING (true)
WITH CHECK (true);

-- 12. Faculty Attendance Workspaces
CREATE TABLE IF NOT EXISTS public.faculty_attendance_workspaces (
  faculty_id uuid PRIMARY KEY,
  data jsonb NOT NULL DEFAULT '{"classes":[],"sessions":[]}'::jsonb,
  version integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.faculty_attendance_workspaces ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.faculty_attendance_workspaces TO authenticated;
GRANT ALL ON public.faculty_attendance_workspaces TO service_role;

DROP POLICY IF EXISTS attendance_workspaces_all ON public.faculty_attendance_workspaces;
DROP POLICY IF EXISTS attendance_workspaces_read ON public.faculty_attendance_workspaces;
CREATE POLICY attendance_workspaces_all ON public.faculty_attendance_workspaces FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- 13. Student Attendance Records
CREATE TABLE IF NOT EXISTS public.student_attendance_records (
  faculty_id uuid NOT NULL,
  session_id text NOT NULL,
  roll_no text NOT NULL,
  class_id text NOT NULL DEFAULT '',
  class_title text NOT NULL DEFAULT '',
  subject text NOT NULL DEFAULT '',
  faculty_name text NOT NULL DEFAULT '',
  session_date date NOT NULL DEFAULT CURRENT_DATE,
  slots text[] NOT NULL DEFAULT '{}',
  present boolean NOT NULL DEFAULT false,
  saved_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (faculty_id, session_id, roll_no)
);

ALTER TABLE public.student_attendance_records ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.student_attendance_records TO authenticated;
GRANT ALL ON public.student_attendance_records TO service_role;

DROP POLICY IF EXISTS student_attendance_all ON public.student_attendance_records;
DROP POLICY IF EXISTS student_attendance_read ON public.student_attendance_records;
CREATE POLICY student_attendance_all ON public.student_attendance_records FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- =====================================================================
-- 14. Helper Functions: Official MCA Roll & Roll Number Guard
-- =====================================================================
CREATE OR REPLACE FUNCTION public.is_official_mca_roll(r text)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT r IS NOT NULL AND r ~ '^MC2628[0-9]{3}$' AND substr(r, 7)::int BETWEEN 1 AND 268
$$;

GRANT EXECUTE ON FUNCTION public.is_official_mca_roll(text) TO authenticated, anon;

CREATE OR REPLACE FUNCTION public.guard_profile_roll_no()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  NEW.roll_no := nullif(upper(btrim(NEW.roll_no)), '');
  IF NEW.roll_no IS NOT DISTINCT FROM OLD.roll_no THEN RETURN NEW; END IF;
  IF auth.uid() IS NOT NULL AND public.is_official_mca_roll(OLD.roll_no)
     AND NOT public.has_role(auth.uid(), 'admin') AND NOT public.has_role(auth.uid(), 'faculty') THEN
    RAISE EXCEPTION 'ROLL_LOCKED: Your roll number is locked. Ask your faculty to change it.';
  END IF;
  IF NEW.roll_no IS NOT NULL AND NOT public.is_official_mca_roll(NEW.roll_no) THEN
    RAISE EXCEPTION 'ROLL_INVALID: This roll number is not on the official MCA-I list.';
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS profiles_guard_roll_no ON public.profiles;
CREATE TRIGGER profiles_guard_roll_no BEFORE UPDATE OF roll_no ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_roll_no();

CREATE OR REPLACE FUNCTION public.staff_set_student_roll_no(student_email text, new_roll text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE target uuid; r text := nullif(upper(btrim(new_roll)), '');
BEGIN
  IF NOT (public.has_role(auth.uid(), 'faculty') OR public.has_role(auth.uid(), 'admin')) THEN
    RAISE EXCEPTION 'NOT_ALLOWED: Only faculty or admin can change roll numbers.';
  END IF;
  SELECT p.id INTO target FROM public.profiles p WHERE lower(p.email) = lower(btrim(student_email));
  IF target IS NULL THEN
    RAISE EXCEPTION 'NO_STUDENT: No student account uses that email.';
  END IF;
  IF r IS NOT NULL AND EXISTS (SELECT 1 FROM public.profiles WHERE roll_no = r AND id <> target) THEN
    RAISE EXCEPTION 'ROLL_TAKEN: That roll number is already linked to another account.';
  END IF;
  UPDATE public.profiles SET roll_no = r, updated_at = now() WHERE id = target;
END $$;

GRANT EXECUTE ON FUNCTION public.staff_set_student_roll_no(text, text) TO authenticated, anon;

-- =====================================================================
-- 15. Test Marks Table (Internal Marks Entry)
-- =====================================================================
CREATE TABLE IF NOT EXISTS public.test_marks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  faculty_id uuid NOT NULL,
  faculty_name text NOT NULL DEFAULT '',
  division text NOT NULL,
  subject text NOT NULL,
  test_name text NOT NULL,
  max_marks numeric NOT NULL,
  roll_no text NOT NULL,
  student_name text NOT NULL DEFAULT '',
  marks numeric,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT test_marks_unique UNIQUE (faculty_id, division, subject, test_name, roll_no),
  CONSTRAINT test_marks_div CHECK (division IN ('A','B','C','D')),
  CONSTRAINT test_marks_max CHECK (max_marks > 0 AND max_marks <= 1000),
  CONSTRAINT test_marks_range CHECK (marks IS NULL OR (marks >= 0 AND marks <= max_marks)),
  CONSTRAINT test_marks_name CHECK (length(btrim(test_name)) BETWEEN 1 AND 100 AND length(btrim(subject)) BETWEEN 1 AND 150)
);

ALTER TABLE public.test_marks ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.test_marks TO authenticated;
GRANT ALL ON public.test_marks TO service_role;

DROP POLICY IF EXISTS marks_faculty_all ON public.test_marks;
CREATE POLICY marks_faculty_all ON public.test_marks FOR ALL TO authenticated 
USING (faculty_id = auth.uid() OR public.has_role(auth.uid(), 'faculty') OR public.has_role(auth.uid(), 'admin'))
WITH CHECK (faculty_id = auth.uid() OR public.has_role(auth.uid(), 'faculty') OR public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS marks_student_own ON public.test_marks;
CREATE POLICY marks_student_own ON public.test_marks FOR SELECT TO authenticated 
USING (public.is_official_mca_roll(roll_no) AND roll_no = (SELECT p.roll_no FROM public.profiles p WHERE p.id = auth.uid()));

CREATE OR REPLACE FUNCTION public.fill_marks_faculty() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN 
  NEW.roll_no := upper(btrim(NEW.roll_no)); 
  IF NEW.faculty_id IS NULL THEN 
    NEW.faculty_id := coalesce(auth.uid(), '00000000-0000-0000-0000-000000000000'::uuid); 
  END IF;
  SELECT coalesce(full_name, '') INTO NEW.faculty_name FROM public.profiles WHERE id = NEW.faculty_id; 
  NEW.faculty_name := coalesce(NEW.faculty_name, ''); 
  NEW.updated_at := now(); 
  RETURN NEW; 
END $$;

DROP TRIGGER IF EXISTS fill_marks_faculty ON public.test_marks;
CREATE TRIGGER fill_marks_faculty BEFORE INSERT OR UPDATE ON public.test_marks FOR EACH ROW EXECUTE FUNCTION public.fill_marks_faculty();

-- =====================================================================
-- 16. Leave Applications
-- =====================================================================
CREATE TABLE IF NOT EXISTS public.leave_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL DEFAULT auth.uid(),
  student_name text NOT NULL DEFAULT '',
  roll_no text,
  division text,
  from_date date NOT NULL,
  to_date date NOT NULL,
  reason text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  reviewer_name text NOT NULL DEFAULT '',
  reviewer_note text NOT NULL DEFAULT '',
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT leave_status CHECK (status IN ('pending','approved','rejected')),
  CONSTRAINT leave_dates CHECK (to_date >= from_date AND to_date - from_date <= 60),
  CONSTRAINT leave_reason CHECK (length(btrim(reason)) BETWEEN 3 AND 1000)
);

ALTER TABLE public.leave_applications ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.leave_applications TO authenticated;
GRANT ALL ON public.leave_applications TO service_role;

DROP POLICY IF EXISTS leave_all ON public.leave_applications;
DROP POLICY IF EXISTS leave_student_own_read ON public.leave_applications;
DROP POLICY IF EXISTS leave_staff_read ON public.leave_applications;
DROP POLICY IF EXISTS leave_student_insert ON public.leave_applications;
CREATE POLICY leave_all ON public.leave_applications FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE OR REPLACE FUNCTION public.fill_leave_student() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  SELECT coalesce(full_name,''), roll_no, division INTO NEW.student_name, NEW.roll_no, NEW.division FROM public.profiles WHERE id = NEW.student_id;
  NEW.student_name := coalesce(NEW.student_name,''); NEW.status := 'pending'; NEW.reviewer_name := ''; NEW.reviewer_note := ''; NEW.reviewed_at := NULL;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS fill_leave_student ON public.leave_applications;
CREATE TRIGGER fill_leave_student BEFORE INSERT ON public.leave_applications FOR EACH ROW EXECUTE FUNCTION public.fill_leave_student();

CREATE OR REPLACE FUNCTION public.review_leave(leave_id uuid, decision text, note text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT (public.has_role(auth.uid(),'faculty') OR public.has_role(auth.uid(),'admin')) THEN RAISE EXCEPTION 'NOT_ALLOWED'; END IF;
  IF decision NOT IN ('approved','rejected') THEN RAISE EXCEPTION 'Invalid decision'; END IF;
  UPDATE public.leave_applications SET status = decision, reviewer_note = left(coalesce(note,''), 500),
    reviewer_name = coalesce((SELECT full_name FROM public.profiles WHERE id = auth.uid()), ''), reviewed_at = now()
  WHERE id = leave_id AND status = 'pending';
  IF NOT FOUND THEN RAISE EXCEPTION 'This request was already reviewed.'; END IF;
END $$;

GRANT EXECUTE ON FUNCTION public.review_leave(uuid,text,text) TO authenticated;

-- =====================================================================
-- 17. Lecture Feedback
-- =====================================================================
CREATE TABLE IF NOT EXISTS public.lecture_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL DEFAULT auth.uid(),
  faculty_id uuid NOT NULL,
  subject text NOT NULL,
  rating smallint NOT NULL,
  comment text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT feedback_once UNIQUE (student_id, faculty_id, subject),
  CONSTRAINT feedback_rating CHECK (rating BETWEEN 1 AND 5),
  CONSTRAINT feedback_comment CHECK (length(comment) <= 1000),
  CONSTRAINT feedback_subject CHECK (length(btrim(subject)) BETWEEN 1 AND 150)
);

ALTER TABLE public.lecture_feedback ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT ON public.lecture_feedback TO authenticated;
GRANT ALL ON public.lecture_feedback TO service_role;

DROP POLICY IF EXISTS feedback_student_own_read ON public.lecture_feedback;
CREATE POLICY feedback_student_own_read ON public.lecture_feedback FOR SELECT TO authenticated USING (student_id = auth.uid());

DROP POLICY IF EXISTS feedback_student_insert ON public.lecture_feedback;
CREATE POLICY feedback_student_insert ON public.lecture_feedback FOR INSERT TO authenticated WITH CHECK (student_id = auth.uid());

CREATE OR REPLACE FUNCTION public.list_faculty_for_feedback() RETURNS TABLE(id uuid, full_name text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.id, p.full_name FROM public.profiles p JOIN public.user_roles r ON r.user_id = p.id AND r.role = 'faculty'
  WHERE auth.uid() IS NOT NULL ORDER BY p.full_name
$$;

GRANT EXECUTE ON FUNCTION public.list_faculty_for_feedback() TO authenticated;

CREATE OR REPLACE FUNCTION public.my_feedback_summary() RETURNS TABLE(subject text, responses bigint, average numeric, r1 bigint, r2 bigint, r3 bigint, r4 bigint, r5 bigint, comments text[]) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT f.subject, count(*), round(avg(f.rating)::numeric, 2),
    count(*) FILTER (WHERE rating=1), count(*) FILTER (WHERE rating=2), count(*) FILTER (WHERE rating=3), count(*) FILTER (WHERE rating=4), count(*) FILTER (WHERE rating=5),
    coalesce(array_agg(f.comment ORDER BY random()) FILTER (WHERE btrim(f.comment) <> ''), '{}')
  FROM public.lecture_feedback f
  WHERE f.faculty_id = auth.uid() AND (public.has_role(auth.uid(),'faculty') OR public.has_role(auth.uid(),'admin'))
  GROUP BY f.subject ORDER BY f.subject
$$;

GRANT EXECUTE ON FUNCTION public.my_feedback_summary() TO authenticated;

-- =====================================================================
-- 18. Storage Bucket: course-resources
-- =====================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('course-resources', 'course-resources', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS resources_storage_insert ON storage.objects;
CREATE POLICY resources_storage_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'course-resources');

DROP POLICY IF EXISTS resources_storage_read ON storage.objects;
CREATE POLICY resources_storage_read ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'course-resources');

DROP POLICY IF EXISTS resources_storage_delete ON storage.objects;
CREATE POLICY resources_storage_delete ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'course-resources');


