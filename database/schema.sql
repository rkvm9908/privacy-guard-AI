
-- ============================================
-- PRIVACYGUARD AI - DATABASE SCHEMA
-- PostgreSQL / Supabase
-- ============================================

-- 1. PROFILES
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT,
    display_name TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. CONVERSATIONS
CREATE TABLE IF NOT EXISTS public.conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    title VARCHAR(150) NOT NULL DEFAULT 'New conversation',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (id, user_id)
);

-- 3. MESSAGES
-- Only sanitized user messages and AI responses are stored.
CREATE TABLE IF NOT EXISTS public.messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID NOT NULL,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

    role VARCHAR(20) NOT NULL
        CHECK (role IN ('user', 'assistant')),

    content TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (id, user_id),

    CONSTRAINT fk_messages_conversation
        FOREIGN KEY (conversation_id, user_id)
        REFERENCES public.conversations(id, user_id)
        ON DELETE CASCADE
);

-- 4. PRIVACY REPORTS
-- Never store original PII values in this table.
CREATE TABLE IF NOT EXISTS public.privacy_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    message_id UUID NOT NULL UNIQUE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

    detected_entities JSONB NOT NULL DEFAULT '[]'::JSONB
        CHECK (jsonb_typeof(detected_entities) = 'array'),

    total_detected INTEGER NOT NULL DEFAULT 0
        CHECK (total_detected >= 0),

    total_redacted INTEGER NOT NULL DEFAULT 0
        CHECK (total_redacted >= 0),

    privacy_check_passed BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_privacy_report_message
        FOREIGN KEY (message_id, user_id)
        REFERENCES public.messages(id, user_id)
        ON DELETE CASCADE
);

-- 5. USER SETTINGS
CREATE TABLE IF NOT EXISTS public.user_settings (
    user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,

    save_chat_history BOOLEAN NOT NULL DEFAULT TRUE,
    show_privacy_reports BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================
-- UPDATED_AT TRIGGER FUNCTION
-- ============================================

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_updated_at ON public.profiles;

CREATE TRIGGER profiles_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS conversations_updated_at ON public.conversations;

CREATE TRIGGER conversations_updated_at
BEFORE UPDATE ON public.conversations
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS user_settings_updated_at ON public.user_settings;

CREATE TRIGGER user_settings_updated_at
BEFORE UPDATE ON public.user_settings
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

-- ============================================
-- AUTOMATIC PROFILE AND SETTINGS CREATION
-- ============================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN

    INSERT INTO public.profiles (
        id,
        email,
        display_name
    )
    VALUES (
        NEW.id,
        NEW.email,
        NULLIF(BTRIM(NEW.raw_user_meta_data ->> 'display_name'), '')
    )
    ON CONFLICT (id)
    DO UPDATE SET email = EXCLUDED.email;

    INSERT INTO public.user_settings (user_id)
    VALUES (NEW.id)
    ON CONFLICT (user_id) DO NOTHING;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_user();

-- ============================================
-- BACKFILL EXISTING AUTH USERS
-- ============================================

INSERT INTO public.profiles (id, email, display_name)
SELECT
    id,
    email,
    NULLIF(BTRIM(raw_user_meta_data ->> 'display_name'), '')
FROM auth.users
ON CONFLICT (id)
DO UPDATE SET email = EXCLUDED.email;

INSERT INTO public.user_settings (user_id)
SELECT id FROM auth.users
ON CONFLICT (user_id) DO NOTHING;
