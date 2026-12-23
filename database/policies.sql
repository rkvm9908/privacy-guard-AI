-- ============================================
-- PRIVACYGUARD AI - DATABASE SECURITY
-- Backend-only access for sensitive application data
-- ============================================

-- 1. ENABLE ROW LEVEL SECURITY
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.privacy_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;


-- 2. REMOVE OLD POLICIES
DROP POLICY IF EXISTS profiles_select_own ON public.profiles;
DROP POLICY IF EXISTS profiles_update_own ON public.profiles;

DROP POLICY IF EXISTS conversations_owner_access ON public.conversations;
DROP POLICY IF EXISTS messages_owner_access ON public.messages;
DROP POLICY IF EXISTS privacy_reports_owner_access ON public.privacy_reports;

DROP POLICY IF EXISTS settings_select_own ON public.user_settings;
DROP POLICY IF EXISTS settings_update_own ON public.user_settings;


-- 3. REMOVE DIRECT BROWSER TABLE PRIVILEGES
REVOKE ALL ON TABLE
    public.profiles,
    public.conversations,
    public.messages,
    public.privacy_reports,
    public.user_settings
FROM anon, authenticated;


-- 4. PROFILES
-- Authenticated users can only read their own profile
-- and update the display_name column.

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

GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (display_name)
ON public.profiles TO authenticated;


-- 5. USER SETTINGS
-- Users can read and update only their own preferences.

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

GRANT SELECT ON public.user_settings TO authenticated;

GRANT UPDATE (
    save_chat_history,
    show_privacy_reports
)
ON public.user_settings TO authenticated;


-- 6. SENSITIVE TABLES
-- No authenticated browser access.
-- Backend accesses these using SUPABASE_SECRET_KEY.

GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public.conversations
TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public.messages
TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public.privacy_reports
TO service_role;


-- 7. BACKEND PROFILE / SETTINGS ACCESS
GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public.profiles
TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public.user_settings
TO service_role;


-- ============================================
-- END
-- ============================================