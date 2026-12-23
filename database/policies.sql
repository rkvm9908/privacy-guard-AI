
-- ============================================
-- PRIVACYGUARD AI - ROW LEVEL SECURITY
-- ============================================

-- Enable RLS on every user-owned table.
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.privacy_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;

-- Remove previous policies if this script is run again.
DROP POLICY IF EXISTS profiles_select_own ON public.profiles;
DROP POLICY IF EXISTS profiles_update_own ON public.profiles;

DROP POLICY IF EXISTS conversations_owner_access ON public.conversations;
DROP POLICY IF EXISTS messages_owner_access ON public.messages;
DROP POLICY IF EXISTS privacy_reports_owner_access ON public.privacy_reports;

DROP POLICY IF EXISTS settings_select_own ON public.user_settings;
DROP POLICY IF EXISTS settings_update_own ON public.user_settings;

-- PROFILES: users can view and update their own profile.
CREATE POLICY profiles_select_own
ON public.profiles
FOR SELECT
TO authenticated
USING (id = (SELECT auth.uid()));

CREATE POLICY profiles_update_own
ON public.profiles
FOR UPDATE
TO authenticated
USING (id = (SELECT auth.uid()))
WITH CHECK (id = (SELECT auth.uid()));

-- CONVERSATIONS: owner-only CRUD.
CREATE POLICY conversations_owner_access
ON public.conversations
FOR ALL
TO authenticated
USING (user_id = (SELECT auth.uid()))
WITH CHECK (user_id = (SELECT auth.uid()));

-- MESSAGES: owner-only CRUD.
CREATE POLICY messages_owner_access
ON public.messages
FOR ALL
TO authenticated
USING (user_id = (SELECT auth.uid()))
WITH CHECK (user_id = (SELECT auth.uid()));

-- PRIVACY REPORTS: owner-only CRUD.
CREATE POLICY privacy_reports_owner_access
ON public.privacy_reports
FOR ALL
TO authenticated
USING (user_id = (SELECT auth.uid()))
WITH CHECK (user_id = (SELECT auth.uid()));

-- USER SETTINGS: users can view their own settings.
CREATE POLICY settings_select_own
ON public.user_settings
FOR SELECT
TO authenticated
USING (user_id = (SELECT auth.uid()));

CREATE POLICY settings_update_own
ON public.user_settings
FOR UPDATE
TO authenticated
USING (user_id = (SELECT auth.uid()))
WITH CHECK (user_id = (SELECT auth.uid()));

-- ============================================
-- TABLE PRIVILEGES
-- ============================================

GRANT USAGE ON SCHEMA public TO authenticated;

REVOKE ALL ON TABLE
    public.profiles,
    public.conversations,
    public.messages,
    public.privacy_reports,
    public.user_settings
FROM anon, authenticated;

-- Profiles: read own profile and update display name only.
GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (display_name) ON public.profiles TO authenticated;

-- Application data: authenticated users, filtered by RLS.
GRANT SELECT, INSERT, UPDATE, DELETE
ON public.conversations TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
ON public.messages TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
ON public.privacy_reports TO authenticated;

-- Settings: users can read and update preference fields.
GRANT SELECT ON public.user_settings TO authenticated;
GRANT UPDATE (save_chat_history, show_privacy_reports)
ON public.user_settings TO authenticated;
