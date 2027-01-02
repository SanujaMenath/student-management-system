import type { User } from '@supabase/supabase-js';
import type { Database } from '@/types/database';

/** Role values defined by the `public.user_role` Postgres enum. */
export type UserRole = Database['public']['Enums']['user_role'];

/** Full `public.profiles` row returned by Supabase queries. */
export type Profile = Database['public']['Tables']['profiles']['Row'];

/** Payload accepted when inserting a `public.profiles` row. */
export type ProfileInsert = Database['public']['Tables']['profiles']['Insert'];

/** Payload accepted when updating a `public.profiles` row. */
export type ProfileUpdate = Database['public']['Tables']['profiles']['Update'];

/** Minimal authenticated user shape from Supabase Auth. */
export type AuthUser = User;

/** Summary displayed in portal headers and sidebars. */
export interface PortalUserSummary {
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  initials: string;
  unreadNotifications: number;
}
