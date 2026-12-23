-- =====================================================
-- PRIVACYGUARD AI - ROW LEVEL SECURITY & PERMISSIONS
-- =====================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.privacy_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;

-- Remove existing policies before recreating them.

DROP POLICY IF EXISTS profiles_select_own
ON public.profiles;

DROP POLICY IF EXISTS profiles_update_own
ON public.profiles;

DROP POLICY IF EXISTS conversations_owner_access
ON public.conversations;

DROP POLICY IF EXISTS messages_owner_access
ON public.messages;

DROP POLICY IF EXISTS privacy_reports_owner_access
ON public.privacy_reports;

DROP POLICY IF EXISTS settings_select_own
ON public.user_settings;

DROP POLICY IF EXISTS settings_update_own
ON public.user_settings;


-- PROFILES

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


-- USER SETTINGS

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


-- CONVERSATIONS / MESSAGES / PRIVACY REPORTS
-- These tables are accessed through the backend only.
-- Backend authorization checks ownership on every query.


-- Remove direct client permissions.

REVOKE ALL ON TABLE
    public.profiles,
    public.conversations,
    public.messages,
    public.privacy_reports,
    public.user_settings
FROM anon, authenticated;


-- Profile permissions.

GRANT SELECT ON public.profiles TO authenticated;

GRANT UPDATE (display_name)
ON public.profiles
TO authenticated;


-- Settings permissions.

GRANT SELECT ON public.user_settings TO authenticated;

GRANT UPDATE (
    save_chat_history,
    show_privacy_reports
)
ON public.user_settings
TO authenticated;


-- Backend service-role permissions.

GRANT SELECT, INSERT, UPDATE, DELETE
ON public.conversations
TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE
ON public.messages
TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE
ON public.privacy_reports
TO service_role;