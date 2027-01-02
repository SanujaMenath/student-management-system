-- Add the explicit auth-user link while preserving profile_id for existing
-- portal queries and policies.
ALTER TABLE public.staff
  ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

UPDATE public.staff
SET user_id = profile_id
WHERE user_id IS NULL AND profile_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_staff_user_id
  ON public.staff(user_id)
  WHERE user_id IS NOT NULL;
