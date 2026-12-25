-- 002_rls_policies.sql
-- Workshop-level Row Level Security (RLS)

ALTER TABLE public.workshops ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.machines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.breakdowns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Helper function: current user's workshop_id
CREATE OR REPLACE FUNCTION public.current_workshop_id()
RETURNS UUID AS $$
    SELECT workshop_id FROM public.profiles WHERE id = auth.uid();
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- Helper function: current user's role
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT AS $$
    SELECT role FROM public.profiles WHERE id = auth.uid();
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- WORKSHOPS
CREATE POLICY "Users can view own workshop"
    ON public.workshops FOR SELECT
    USING (id = public.current_workshop_id());

CREATE POLICY "Admins can update own workshop"
    ON public.workshops FOR UPDATE
    USING (id = public.current_workshop_id() AND public.current_user_role() = 'admin');

-- PROFILES
CREATE POLICY "Users can view profiles in same workshop"
    ON public.profiles FOR SELECT
    USING (workshop_id = public.current_workshop_id() OR id = auth.uid());

CREATE POLICY "Users can update own profile"
    ON public.profiles FOR UPDATE
    USING (id = auth.uid());

CREATE POLICY "Admins can update workshop member profiles"
    ON public.profiles FOR UPDATE
    USING (workshop_id = public.current_workshop_id() AND public.current_user_role() = 'admin');

-- MACHINES
CREATE POLICY "Workshop members can view machines"
    ON public.machines FOR SELECT
    USING (workshop_id = public.current_workshop_id());

CREATE POLICY "Admins can insert machines"
    ON public.machines FOR INSERT
    WITH CHECK (workshop_id = public.current_workshop_id() AND public.current_user_role() = 'admin');

CREATE POLICY "Admins can update machines"
    ON public.machines FOR UPDATE
    USING (workshop_id = public.current_workshop_id() AND public.current_user_role() = 'admin');

CREATE POLICY "Admins can delete machines"
    ON public.machines FOR DELETE
    USING (workshop_id = public.current_workshop_id() AND public.current_user_role() = 'admin');

-- SERVICE RECORDS
CREATE POLICY "Workshop members can view service records"
    ON public.service_records FOR SELECT
    USING (workshop_id = public.current_workshop_id());

CREATE POLICY "Admins and technicians can insert service records"
    ON public.service_records FOR INSERT
    WITH CHECK (
        workshop_id = public.current_workshop_id()
        AND public.current_user_role() IN ('admin', 'technician')
    );

CREATE POLICY "Admins and technicians can update service records"
    ON public.service_records FOR UPDATE
    USING (
        workshop_id = public.current_workshop_id()
        AND public.current_user_role() IN ('admin', 'technician')
    );

-- BREAKDOWNS
CREATE POLICY "Workshop members can view breakdowns"
    ON public.breakdowns FOR SELECT
    USING (workshop_id = public.current_workshop_id());

CREATE POLICY "Admins and technicians can insert breakdowns"
    ON public.breakdowns FOR INSERT
    WITH CHECK (
        workshop_id = public.current_workshop_id()
        AND public.current_user_role() IN ('admin', 'technician')
    );

CREATE POLICY "Admins and technicians can update breakdowns"
    ON public.breakdowns FOR UPDATE
    USING (
        workshop_id = public.current_workshop_id()
        AND public.current_user_role() IN ('admin', 'technician')
    );

-- NOTIFICATIONS
CREATE POLICY "Workshop members can view notifications"
    ON public.notifications FOR SELECT
    USING (
        workshop_id = public.current_workshop_id()
        AND (user_id IS NULL OR user_id = auth.uid())
    );

CREATE POLICY "Workshop members can mark own notifications read"
    ON public.notifications FOR UPDATE
    USING (
        workshop_id = public.current_workshop_id()
        AND (user_id IS NULL OR user_id = auth.uid())
    );
