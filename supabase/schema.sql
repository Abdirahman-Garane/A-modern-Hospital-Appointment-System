-- =====================================================================
-- MediCare Pro — Hospital Appointment System
-- Supabase schema (PostgreSQL)
-- Run this entire file in the Supabase SQL Editor.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------
create type public.user_role as enum ('admin', 'doctor', 'patient');
create type public.gender as enum ('Male', 'Female', 'Other');
create type public.appointment_status as enum ('Pending', 'Accepted', 'Rejected', 'Completed', 'Cancelled');
create type public.availability_status as enum ('Available', 'Busy', 'On Leave');
create type public.blood_group as enum ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown');

-- ---------------------------------------------------------------------
-- Helper functions (must exist before policies reference them)
-- ---------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where auth_user_id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.current_profile_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id from public.profiles where auth_user_id = auth.uid();
$$;

create or replace function public.current_doctor_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id from public.doctor_profiles where profile_id = public.current_profile_id();
$$;

create or replace function public.current_patient_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id from public.patients where profile_id = public.current_profile_id();
$$;

-- ---------------------------------------------------------------------
-- Table: profiles
-- ---------------------------------------------------------------------
create table public.profiles (
  id           uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique not null references auth.users(id) on delete cascade,
  full_name    text not null,
  email        text not null,
  phone        text,
  gender       public.gender,
  role         public.user_role not null default 'patient',
  avatar_url   text,
  created_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Table: doctor_profiles
-- ---------------------------------------------------------------------
create table public.doctor_profiles (
  id                  uuid primary key default gen_random_uuid(),
  profile_id          uuid unique not null references public.profiles(id) on delete cascade,
  specialization      text not null default 'General Medicine',
  qualification       text,
  experience_years    integer,
  consultation_fee    numeric(10,2),
  bio                 text,
  availability_status public.availability_status not null default 'Available',
  created_at          timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Table: patients
-- ---------------------------------------------------------------------
create table public.patients (
  id               uuid primary key default gen_random_uuid(),
  profile_id       uuid unique not null references public.profiles(id) on delete cascade,
  date_of_birth    date,
  blood_group      public.blood_group,
  emergency_contact text,
  address          text,
  created_at       timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Table: appointments
-- ---------------------------------------------------------------------
create table public.appointments (
  id               uuid primary key default gen_random_uuid(),
  patient_id       uuid not null references public.patients(id) on delete cascade,
  doctor_id        uuid not null references public.doctor_profiles(id) on delete cascade,
  appointment_date date not null,
  appointment_time time not null,
  reason           text,
  status           public.appointment_status not null default 'Pending',
  created_at       timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Table: medical_records
-- ---------------------------------------------------------------------
create table public.medical_records (
  id             uuid primary key default gen_random_uuid(),
  appointment_id uuid not null references public.appointments(id) on delete cascade,
  patient_id     uuid not null references public.patients(id) on delete cascade,
  doctor_id      uuid not null references public.doctor_profiles(id) on delete cascade,
  diagnosis      text not null,
  symptoms       text,
  treatment      text,
  notes          text,
  created_at     timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Table: prescriptions
-- ---------------------------------------------------------------------
create table public.prescriptions (
  id               uuid primary key default gen_random_uuid(),
  medical_record_id uuid not null references public.medical_records(id) on delete cascade,
  medicine_name    text not null,
  dosage           text,
  frequency        text,
  duration         text,
  instructions     text,
  created_at       timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Table: notifications
-- ---------------------------------------------------------------------
create table public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles(id) on delete cascade,
  title      text not null,
  message    text not null,
  is_read    boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Table: hospital_settings
-- ---------------------------------------------------------------------
create table public.hospital_settings (
  id            uuid primary key default gen_random_uuid(),
  hospital_name text not null default 'MediCare Pro Hospital',
  address       text,
  phone         text,
  email         text,
  opening_time  text,
  closing_time  text
);

insert into public.hospital_settings (hospital_name, address, phone, email, opening_time, closing_time)
values ('MediCare Pro Hospital', '12 Health Avenue, Wellness City', '+1 555 010 2030', 'care@medicarepro.health', '08:00', '17:00');

-- ---------------------------------------------------------------------
-- Table: audit_logs
-- ---------------------------------------------------------------------
create table public.audit_logs (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid references public.profiles(id) on delete set null,
  action     text not null,
  module     text not null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------
create index idx_appointments_patient on public.appointments (patient_id);
create index idx_appointments_doctor on public.appointments (doctor_id);
create index idx_appointments_date on public.appointments (appointment_date);
create index idx_appointments_doctor_date on public.appointments (doctor_id, appointment_date);

-- Hard enforcement: no two active appointments for the same doctor at the
-- same date+time, and no double booking by the same patient at the same slot.
create unique index idx_no_overlap_doctor on public.appointments
  (doctor_id, appointment_date, appointment_time)
  where status in ('Pending', 'Accepted');

create unique index idx_no_overlap_patient on public.appointments
  (patient_id, appointment_date, appointment_time)
  where status in ('Pending', 'Accepted');
create index idx_records_patient on public.medical_records (patient_id);
create index idx_records_doctor on public.medical_records (doctor_id);
create index idx_prescriptions_record on public.prescriptions (medical_record_id);
create index idx_notifications_user on public.notifications (user_id, is_read);
create index idx_audit_user on public.audit_logs (user_id);
create index idx_profiles_auth on public.profiles (auth_user_id);

-- ---------------------------------------------------------------------
-- Trigger: create profile / doctor / patient rows on signup
-- ---------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role      public.user_role;
  v_full_name text;
  v_phone     text;
  v_gender    text;
  v_profile_id uuid;
begin
  v_role := coalesce(
    (new.raw_user_meta_data ->> 'role')::public.user_role,
    'patient'::public.user_role
  );
  v_full_name := coalesce(
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    nullif(new.raw_user_meta_data ->> 'name', ''),
    split_part(new.email, '@', 1)
  );
  v_phone := new.raw_user_meta_data ->> 'phone';
  v_gender := new.raw_user_meta_data ->> 'gender';

  insert into public.profiles (auth_user_id, full_name, email, phone, gender, role)
  values (new.id, v_full_name, new.email, nullif(v_phone, ''), nullif(v_gender, '')::public.gender, v_role)
  returning id into v_profile_id;

  if v_role = 'doctor' then
    insert into public.doctor_profiles (profile_id)
    values (v_profile_id);
  end if;

  if v_role = 'patient' then
    insert into public.patients (profile_id)
    values (v_profile_id);
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- Trigger: automatic notifications for appointment events
-- ---------------------------------------------------------------------
create or replace function public.handle_appointment_notifications()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_patient_profile uuid;
  v_doctor_profile  uuid;
  v_patient_name    text;
  v_doctor_name     text;
  v_date            text;
  v_time            text;
begin
  select pt.profile_id into v_patient_profile
  from public.patients pt where pt.id = new.patient_id;

  select dp.profile_id into v_doctor_profile
  from public.doctor_profiles dp where dp.id = new.doctor_id;

  select p.full_name into v_patient_name from public.profiles p where p.id = v_patient_profile;
  select p.full_name into v_doctor_name from public.profiles p where p.id = v_doctor_profile;

  v_date := to_char(new.appointment_date, 'Mon DD, YYYY');
  v_time := to_char(new.appointment_time, 'HH24:MI');

  if tg_op = 'INSERT' then
    if v_doctor_profile is not null then
      insert into public.notifications (user_id, title, message)
      values (v_doctor_profile, 'New appointment request',
        v_patient_name || ' booked an appointment on ' || v_date || ' at ' || v_time || '.');
    end if;
  elsif tg_op = 'UPDATE' and new.status is distinct from old.status then
    if v_patient_profile is not null then
      insert into public.notifications (user_id, title, message)
      values (v_patient_profile,
        'Appointment ' || new.status,
        'Your appointment with Dr. ' || v_doctor_name || ' on ' || v_date || ' at ' || v_time ||
        ' is now ' || new.status || '.');
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists on_appointment_changed on public.appointments;
create trigger on_appointment_changed
  after insert or update on public.appointments
  for each row execute function public.handle_appointment_notifications();

-- ---------------------------------------------------------------------
-- Trigger: audit log helper (call from server actions via RPC)
-- ---------------------------------------------------------------------
create or replace function public.log_audit(p_action text, p_module text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.audit_logs (user_id, action, module)
  values (public.current_profile_id(), p_action, p_module);
end;
$$;

-- ---------------------------------------------------------------------
-- Slot availability: returns booked times for a doctor on a date.
-- Security definer so patients can query slots across doctors' schedules.
-- ---------------------------------------------------------------------
create or replace function public.get_booked_slots(p_doctor_id uuid, p_date date)
returns table(slot time)
language sql
stable
security definer
set search_path = public
as $$
  select a.appointment_time
  from public.appointments a
  where a.doctor_id = p_doctor_id
    and a.appointment_date = p_date
    and a.status in ('Pending', 'Accepted');
$$;

-- =====================================================================
-- ROW LEVEL SECURITY
-- =====================================================================
alter table public.profiles           enable row level security;
alter table public.doctor_profiles    enable row level security;
alter table public.patients           enable row level security;
alter table public.appointments       enable row level security;
alter table public.medical_records    enable row level security;
alter table public.prescriptions      enable row level security;
alter table public.notifications      enable row level security;
alter table public.hospital_settings  enable row level security;
alter table public.audit_logs         enable row level security;

-- ---------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------
create policy "profiles_select_own" on public.profiles
  for select to authenticated using (auth_user_id = auth.uid());

create policy "profiles_select_admin" on public.profiles
  for select to authenticated using (public.is_admin());

create policy "profiles_select_doctor_patients" on public.profiles
  for select to authenticated using (
    public.current_doctor_id() is not null
    and role = 'patient'
    and id in (
      select p.profile_id from public.patients p
      where exists (
        select 1 from public.appointments a
        where a.patient_id = p.id and a.doctor_id = public.current_doctor_id()
      )
    )
  );

create policy "profiles_select_patient_doctors" on public.profiles
  for select to authenticated using (
    public.current_patient_id() is not null
    and role = 'doctor'
  );

create policy "profiles_update_own" on public.profiles
  for update to authenticated using (auth_user_id = auth.uid());

create policy "profiles_update_admin" on public.profiles
  for update to authenticated using (public.is_admin());

create policy "profiles_delete_admin" on public.profiles
  for delete to authenticated using (public.is_admin());

-- ---------------------------------------------------------------------
-- doctor_profiles
-- ---------------------------------------------------------------------
create policy "doctors_select_all_authenticated" on public.doctor_profiles
  for select to authenticated using (true);

create policy "doctors_insert_admin" on public.doctor_profiles
  for insert to authenticated with check (public.is_admin());

create policy "doctors_update_own" on public.doctor_profiles
  for update to authenticated using (profile_id = public.current_profile_id());

create policy "doctors_update_admin" on public.doctor_profiles
  for update to authenticated using (public.is_admin());

create policy "doctors_delete_admin" on public.doctor_profiles
  for delete to authenticated using (public.is_admin());

-- ---------------------------------------------------------------------
-- patients
-- ---------------------------------------------------------------------
create policy "patients_select_own" on public.patients
  for select to authenticated using (profile_id = public.current_profile_id());

create policy "patients_select_admin" on public.patients
  for select to authenticated using (public.is_admin());

create policy "patients_select_doctor" on public.patients
  for select to authenticated using (
    public.current_doctor_id() is not null
    and exists (
      select 1 from public.appointments a
      where a.patient_id = patients.id and a.doctor_id = public.current_doctor_id()
    )
  );

create policy "patients_update_own" on public.patients
  for update to authenticated using (profile_id = public.current_profile_id());

create policy "patients_update_admin" on public.patients
  for update to authenticated using (public.is_admin());

create policy "patients_delete_admin" on public.patients
  for delete to authenticated using (public.is_admin());

-- ---------------------------------------------------------------------
-- appointments
-- ---------------------------------------------------------------------
create policy "appointments_select_patient" on public.appointments
  for select to authenticated using (patient_id = public.current_patient_id());

create policy "appointments_select_doctor" on public.appointments
  for select to authenticated using (doctor_id = public.current_doctor_id());

create policy "appointments_select_admin" on public.appointments
  for select to authenticated using (public.is_admin());

create policy "appointments_insert_patient" on public.appointments
  for insert to authenticated with check (patient_id = public.current_patient_id());

create policy "appointments_insert_admin" on public.appointments
  for insert to authenticated with check (public.is_admin());

create policy "appointments_update_patient" on public.appointments
  for update to authenticated using (patient_id = public.current_patient_id());

create policy "appointments_update_doctor" on public.appointments
  for update to authenticated using (doctor_id = public.current_doctor_id());

create policy "appointments_update_admin" on public.appointments
  for update to authenticated using (public.is_admin());

create policy "appointments_delete_admin" on public.appointments
  for delete to authenticated using (public.is_admin());

-- ---------------------------------------------------------------------
-- medical_records
-- ---------------------------------------------------------------------
create policy "records_select_patient" on public.medical_records
  for select to authenticated using (patient_id = public.current_patient_id());

create policy "records_select_doctor" on public.medical_records
  for select to authenticated using (doctor_id = public.current_doctor_id());

create policy "records_select_admin" on public.medical_records
  for select to authenticated using (public.is_admin());

create policy "records_insert_doctor" on public.medical_records
  for insert to authenticated with check (doctor_id = public.current_doctor_id());

create policy "records_insert_admin" on public.medical_records
  for insert to authenticated with check (public.is_admin());

create policy "records_update_doctor" on public.medical_records
  for update to authenticated using (doctor_id = public.current_doctor_id());

create policy "records_update_admin" on public.medical_records
  for update to authenticated using (public.is_admin());

create policy "records_delete_admin" on public.medical_records
  for delete to authenticated using (public.is_admin());

-- ---------------------------------------------------------------------
-- prescriptions
-- ---------------------------------------------------------------------
create policy "prescriptions_select_patient" on public.prescriptions
  for select to authenticated using (
    exists (
      select 1 from public.medical_records mr
      where mr.id = prescriptions.medical_record_id
        and mr.patient_id = public.current_patient_id()
    )
  );

create policy "prescriptions_select_doctor" on public.prescriptions
  for select to authenticated using (
    exists (
      select 1 from public.medical_records mr
      where mr.id = prescriptions.medical_record_id
        and mr.doctor_id = public.current_doctor_id()
    )
  );

create policy "prescriptions_select_admin" on public.prescriptions
  for select to authenticated using (public.is_admin());

create policy "prescriptions_insert_doctor" on public.prescriptions
  for insert to authenticated with check (
    exists (
      select 1 from public.medical_records mr
      where mr.id = prescriptions.medical_record_id
        and mr.doctor_id = public.current_doctor_id()
    )
  );

create policy "prescriptions_insert_admin" on public.prescriptions
  for insert to authenticated with check (public.is_admin());

create policy "prescriptions_update_doctor" on public.prescriptions
  for update to authenticated using (
    exists (
      select 1 from public.medical_records mr
      where mr.id = prescriptions.medical_record_id
        and mr.doctor_id = public.current_doctor_id()
    )
  );

create policy "prescriptions_update_admin" on public.prescriptions
  for update to authenticated using (public.is_admin());

create policy "prescriptions_delete_doctor" on public.prescriptions
  for delete to authenticated using (
    exists (
      select 1 from public.medical_records mr
      where mr.id = prescriptions.medical_record_id
        and mr.doctor_id = public.current_doctor_id()
    )
  );

create policy "prescriptions_delete_admin" on public.prescriptions
  for delete to authenticated using (public.is_admin());

-- ---------------------------------------------------------------------
-- notifications
-- ---------------------------------------------------------------------
create policy "notifications_select_own" on public.notifications
  for select to authenticated using (user_id = public.current_profile_id());

create policy "notifications_select_admin" on public.notifications
  for select to authenticated using (public.is_admin());

create policy "notifications_update_own" on public.notifications
  for update to authenticated using (user_id = public.current_profile_id());

create policy "notifications_update_admin" on public.notifications
  for update to authenticated using (public.is_admin());

create policy "notifications_delete_admin" on public.notifications
  for delete to authenticated using (public.is_admin());

-- ---------------------------------------------------------------------
-- hospital_settings
-- ---------------------------------------------------------------------
create policy "settings_select_authenticated" on public.hospital_settings
  for select to authenticated using (true);

create policy "settings_insert_admin" on public.hospital_settings
  for insert to authenticated with check (public.is_admin());

create policy "settings_update_admin" on public.hospital_settings
  for update to authenticated using (public.is_admin());

create policy "settings_delete_admin" on public.hospital_settings
  for delete to authenticated using (public.is_admin());

-- ---------------------------------------------------------------------
-- audit_logs
-- ---------------------------------------------------------------------
create policy "audit_insert_authenticated" on public.audit_logs
  for insert to authenticated with check (user_id = public.current_profile_id());

create policy "audit_select_admin" on public.audit_logs
  for select to authenticated using (public.is_admin());

-- ---------------------------------------------------------------------
-- Storage: avatar bucket
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

create policy "avatars_select_public" on storage.objects
  for select to public using (bucket_id = 'avatars');

create policy "avatars_insert_own" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "avatars_update_own" on storage.objects
  for update to authenticated using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "avatars_delete_own" on storage.objects
  for delete to authenticated using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
