export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {

  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      admission_forms: {
        Row: {
          created_at: string
          file_name: string
          file_path: string
          file_size: number | null
          id: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          file_name: string
          file_path: string
          file_size?: number | null
          id?: never
        }
        Update: {
          created_at?: string
          file_name?: string
          file_path?: string
          file_size?: number | null
          id?: never
        }
        Relationships: []
      }
      admissions: {
        Row: {
          child_name: string
          created_at: string
          date_of_birth: string
          id: number
          parent_email: string | null
          parent_name: string
          parent_phone: string
          program: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          child_name: string
          created_at?: string
          date_of_birth: string
          id?: number
          parent_email?: string | null
          parent_name: string
          parent_phone: string
          program: string
          status?: string
          updated_at?: string
        }
        Update: {
          child_name?: string
          created_at?: string
          date_of_birth?: string
          id?: number
          parent_email?: string | null
          parent_name?: string
          parent_phone?: string
          program?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      announcements: {
        Row: {
          category: string
          content: string
          created_at: string
          id: string
          is_important: boolean
          published_at: string
          published_by: string | null
          target_class: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          content: string
          created_at?: string
          id: string
          is_important?: boolean
          published_at?: string
          published_by?: string | null
          target_class?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          category?: string
          content?: string
          created_at?: string
          id?: string
          is_important?: boolean
          published_at?: string
          published_by?: string | null
          target_class?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      career_applications: {
        Row: {
          cover_message: string
          created_at: string
          cv_mime_type: string | null
          cv_original_name: string | null
          cv_size_bytes: number | null
          cv_storage_path: string | null
          email: string
          full_name: string
          id: string
          phone: string
          position: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cover_message: string
          created_at?: string
          cv_mime_type?: string | null
          cv_original_name?: string | null
          cv_size_bytes?: number | null
          cv_storage_path?: string | null
          email: string
          full_name: string
          id?: string
          phone: string
          position: string
          status?: string
          updated_at?: string
        }
        Update: {
          cover_message?: string
          created_at?: string
          cv_mime_type?: string | null
          cv_original_name?: string | null
          cv_size_bytes?: number | null
          cv_storage_path?: string | null
          email?: string
          full_name?: string
          id?: string
          phone?: string
          position?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      classes: {
        Row: {
          age_group: string | null
          capacity: number
          created_at: string
          id: number
          name: string
          room_number: string | null
          schedule: string | null
          teacher_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          age_group?: string | null
          capacity?: number
          created_at?: string
          id?: number
          name: string
          room_number?: string | null
          schedule?: string | null
          teacher_id?: string | null
          updated_at?: string
        }
        Update: {
          age_group?: string | null
          capacity?: number
          created_at?: string
          id?: number
          name?: string
          room_number?: string | null
          schedule?: string | null
          teacher_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "classes_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          created_at: string
          description: string | null
          event_date: string
          event_time: string
          id: string
          location: string
          status: Database["public"]["Enums"]["event_status"]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          event_date: string
          event_time?: string
          id: string
          location: string
          status?: Database["public"]["Enums"]["event_status"]
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          event_date?: string
          event_time?: string
          id?: string
          location?: string
          status?: Database["public"]["Enums"]["event_status"]
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      fee_invoices: {
        Row: {
          amount: number
          amount_paid: number
          billing_month: string
          created_at: string
          due_date: string
          fee_structure_id: number | null
          id: string
          invoice_number: string
          notes: string | null
          paid_at: string | null
          payment_method: Database["public"]["Enums"]["payment_method"] | null
          receipt_number: string | null
          reference_no: string | null
          status: Database["public"]["Enums"]["payment_status"]
          student_id: string
          term: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          amount_paid?: number
          billing_month: string
          created_at?: string
          due_date: string
          fee_structure_id?: number | null
          id?: string
          invoice_number: string
          notes?: string | null
          paid_at?: string | null
          payment_method?: Database["public"]["Enums"]["payment_method"] | null
          receipt_number?: string | null
          reference_no?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          student_id: string
          term: string
          updated_at?: string
        }
        Update: {
          amount?: number
          amount_paid?: number
          billing_month?: string
          created_at?: string
          due_date?: string
          fee_structure_id?: number | null
          id?: string
          invoice_number?: string
          notes?: string | null
          paid_at?: string | null
          payment_method?: Database["public"]["Enums"]["payment_method"] | null
          receipt_number?: string | null
          reference_no?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          student_id?: string
          term?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fee_invoices_fee_structure_id_fkey"
            columns: ["fee_structure_id"]
            isOneToOne: false
            referencedRelation: "fee_structures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fee_invoices_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      fee_structures: {
        Row: {
          amount: number
          billing_month: string
          class_id: number | null
          created_at: string
          description: string | null
          due_date: string
          id: number
          is_active: boolean
          name: string
          term: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          billing_month: string
          class_id?: number | null
          created_at?: string
          description?: string | null
          due_date: string
          id?: number
          is_active?: boolean
          name: string
          term: string
          updated_at?: string
        }
        Update: {
          amount?: number
          billing_month?: string
          class_id?: number | null
          created_at?: string
          description?: string | null
          due_date?: string
          id?: number
          is_active?: boolean
          name?: string
          term?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fee_structures_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      gallery_albums: {
        Row: {
          created_at: string
          description: string
          event_date: string | null
          id: string
          is_published: boolean
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          event_date?: string | null
          id?: string
          is_published?: boolean
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          event_date?: string | null
          id?: string
          is_published?: boolean
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      gallery_images: {
        Row: {
          album_id: string
          caption: string
          created_at: string
          id: string
          is_published: boolean
          storage_path: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          album_id: string
          caption?: string
          created_at?: string
          id?: string
          is_published?: boolean
          storage_path: string
          updated_at?: string
        }
        Update: {
          album_id?: string
          caption?: string
          created_at?: string
          id?: string
          is_published?: boolean
          storage_path?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "gallery_images_album_id_fkey"
            columns: ["album_id"]
            isOneToOne: false
            referencedRelation: "gallery_albums"
            referencedColumns: ["id"]
          },
        ]
      }
      incident_reports: {
        Row: {
          action_taken: string | null
          admin_notes: string | null
          attachment_mime_type: string | null
          attachment_name: string | null
          attachment_path: string | null
          attachment_size: number | null
          class_id: number
          created_at: string
          description: string
          id: string
          incident_date: string
          incident_type: string
          reporter_profile_id: string
          staff_id: string
          status: string
          student_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          action_taken?: string | null
          admin_notes?: string | null
          attachment_mime_type?: string | null
          attachment_name?: string | null
          attachment_path?: string | null
          attachment_size?: number | null
          class_id: number
          created_at?: string
          description: string
          id?: string
          incident_date: string
          incident_type: string
          reporter_profile_id: string
          staff_id: string
          status?: string
          student_id: string
          updated_at?: string
        }
        Update: {
          action_taken?: string | null
          admin_notes?: string | null
          attachment_mime_type?: string | null
          attachment_name?: string | null
          attachment_path?: string | null
          attachment_size?: number | null
          class_id?: number
          created_at?: string
          description?: string
          id?: string
          incident_date?: string
          incident_type?: string
          reporter_profile_id?: string
          staff_id?: string
          status?: string
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "incident_reports_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "incident_reports_reporter_profile_id_fkey"
            columns: ["reporter_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "incident_reports_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "incident_reports_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_materials: {
        Row: {
          class_id: number
          created_at: string
          description: string | null
          file_name: string
          file_size: number
          file_type: string
          id: string
          storage_path: string
          subject: string
          title: string
          updated_at: string
          uploaded_by: string
        }
        ComputedFields: never
        Insert: {
          class_id: number
          created_at?: string
          description?: string | null
          file_name: string
          file_size: number
          file_type: string
          id?: string
          storage_path: string
          subject: string
          title: string
          updated_at?: string
          uploaded_by: string
        }
        Update: {
          class_id?: number
          created_at?: string
          description?: string | null
          file_name?: string
          file_size?: number
          file_type?: string
          id?: string
          storage_path?: string
          subject?: string
          title?: string
          updated_at?: string
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "learning_materials_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learning_materials_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          is_read: boolean
          link: string | null
          message: string
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean
          link?: string | null
          message: string
          title: string
          type?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean
          link?: string | null
          message?: string
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      nursery_knowledge: {
        Row: {
          category: string
          content: string
          created_at: string
          embedding: string | null
          id: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: string
          content: string
          created_at?: string
          embedding?: string | null
          id?: number
          title: string
          updated_at?: string
        }
        Update: {
          category?: string
          content?: string
          created_at?: string
          embedding?: string | null
          id?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount: number
          created_at: string
          currency: string
          id: string
          invoice_id: string
          notes: string | null
          paid_at: string | null
          payment_method: Database["public"]["Enums"]["payment_method"] | null
          receipt_number: string | null
          reference_no: string | null
          status: Database["public"]["Enums"]["payment_status"]
          stripe_payment_intent_id: string | null
          stripe_session_id: string | null
          student_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          currency?: string
          id?: string
          invoice_id: string
          notes?: string | null
          paid_at?: string | null
          payment_method?: Database["public"]["Enums"]["payment_method"] | null
          receipt_number?: string | null
          reference_no?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          stripe_payment_intent_id?: string | null
          stripe_session_id?: string | null
          student_id?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          id?: string
          invoice_id?: string
          notes?: string | null
          paid_at?: string | null
          payment_method?: Database["public"]["Enums"]["payment_method"] | null
          receipt_number?: string | null
          reference_no?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          stripe_payment_intent_id?: string | null
          stripe_session_id?: string | null
          student_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "fee_invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_update_requests: {
        Row: {
          created_at: string
          id: string
          message: string
          parent_id: string
          resolved_at: string | null
          status: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message: string
          parent_id: string
          resolved_at?: string | null
          status?: string
          student_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          parent_id?: string
          resolved_at?: string | null
          status?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_update_requests_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profile_update_requests_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string
          full_name: string
          id: string
          phone: string | null
          role: Database["public"]["Enums"]["user_role"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email: string
          full_name?: string
          id: string
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Relationships: []
      }
      report_history: {
        Row: {
          class_id: number | null
          export_format: string
          file_name: string
          from_date: string | null
          generated_at: string
          generated_by: string
          id: string
          report_type: string
          to_date: string | null
        }
        ComputedFields: never
        Insert: {
          class_id?: number | null
          export_format: string
          file_name: string
          from_date?: string | null
          generated_at?: string
          generated_by: string
          id?: string
          report_type: string
          to_date?: string | null
        }
        Update: {
          class_id?: number | null
          export_format?: string
          file_name?: string
          from_date?: string | null
          generated_at?: string
          generated_by?: string
          id?: string
          report_type?: string
          to_date?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "report_history_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "report_history_generated_by_fkey"
            columns: ["generated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      staff: {
        Row: {
          assigned_class: string | null
          contact: string
          created_at: string
          full_name: string
          id: string
          profile_id: string | null
          role: string
          status: Database["public"]["Enums"]["staff_status"]
          user_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_class?: string | null
          contact: string
          created_at?: string
          full_name: string
          id: string
          profile_id?: string | null
          role: string
          status?: Database["public"]["Enums"]["staff_status"]
          user_id?: string | null
          updated_at?: string
        }
        Update: {
          assigned_class?: string | null
          contact?: string
          created_at?: string
          full_name?: string
          id?: string
          profile_id?: string | null
          role?: string
          status?: Database["public"]["Enums"]["staff_status"]
          user_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      student_progress: {
        Row: {
          id: string
          learning_area: string
          progress_level: string
          recorded_at: string
          staff_id: string
          student_id: string
          teacher_note: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          learning_area: string
          progress_level: string
          recorded_at?: string
          staff_id: string
          student_id: string
          teacher_note?: string | null
        }
        Update: {
          id?: string
          learning_area?: string
          progress_level?: string
          recorded_at?: string
          staff_id?: string
          student_id?: string
          teacher_note?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "student_progress_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_progress_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      students: {
        Row: {
          admission_number: string
          allergies: string | null
          blood_group: string | null
          class_id: number | null
          created_at: string
          date_of_birth: string
          emergency_contact: string
          first_name: string
          gender: string
          id: string
          last_name: string
          parent_id: string | null
          photo_path: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admission_number: string
          allergies?: string | null
          blood_group?: string | null
          class_id?: number | null
          created_at?: string
          date_of_birth: string
          emergency_contact: string
          first_name: string
          gender: string
          id?: string
          last_name: string
          parent_id?: string | null
          photo_path?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          admission_number?: string
          allergies?: string | null
          blood_group?: string | null
          class_id?: number | null
          created_at?: string
          date_of_birth?: string
          emergency_contact?: string
          first_name?: string
          gender?: string
          id?: string
          last_name?: string
          parent_id?: string | null
          photo_path?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "students_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "students_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      event_notifications: {
        Row: {
          created_at: string | null
          id: string | null
          is_read: boolean | null
          link: string | null
          message: string | null
          title: string | null
          type: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string | null
          is_read?: boolean | null
          link?: string | null
          message?: string | null
          title?: string | null
          type?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string | null
          is_read?: boolean | null
          link?: string | null
          message?: string | null
          title?: string | null
          type?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          amount: number | null
          amount_paid: number | null
          billing_month: string | null
          created_at: string | null
          due_date: string | null
          fee_structure_id: number | null
          id: string | null
          invoice_number: string | null
          notes: string | null
          paid_at: string | null
          payment_method: Database["public"]["Enums"]["payment_method"] | null
          receipt_number: string | null
          reference_no: string | null
          status: Database["public"]["Enums"]["payment_status"] | null
          student_id: string | null
          term: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          amount_paid?: number | null
          billing_month?: string | null
          created_at?: string | null
          due_date?: string | null
          fee_structure_id?: number | null
          id?: string | null
          invoice_number?: string | null
          notes?: string | null
          paid_at?: string | null
          payment_method?: Database["public"]["Enums"]["payment_method"] | null
          receipt_number?: string | null
          reference_no?: string | null
          status?: Database["public"]["Enums"]["payment_status"] | null
          student_id?: string | null
          term?: string | null
          updated_at?: string | null
        }
        Update: {
          amount?: number | null
          amount_paid?: number | null
          billing_month?: string | null
          created_at?: string | null
          due_date?: string | null
          fee_structure_id?: number | null
          id?: string | null
          invoice_number?: string | null
          notes?: string | null
          paid_at?: string | null
          payment_method?: Database["public"]["Enums"]["payment_method"] | null
          receipt_number?: string | null
          reference_no?: string | null
          status?: Database["public"]["Enums"]["payment_status"] | null
          student_id?: string | null
          term?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fee_invoices_fee_structure_id_fkey"
            columns: ["fee_structure_id"]
            isOneToOne: false
            referencedRelation: "fee_structures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fee_invoices_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      update_requests: {
        Row: {
          created_at: string | null
          id: string | null
          message: string | null
          parent_id: string | null
          resolved_at: string | null
          status: string | null
          student_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string | null
          message?: string | null
          parent_id?: string | null
          resolved_at?: string | null
          status?: string | null
          student_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string | null
          message?: string | null
          parent_id?: string | null
          resolved_at?: string | null
          status?: string | null
          student_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profile_update_requests_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profile_update_requests_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      gallery_is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      get_class_id_from_storage_path: {
        Args: { object_path: string }
        Returns: number
      }
      get_my_role: {
        Args: Record<PropertyKey, never>
        Returns: Database["public"]["Enums"]["user_role"]
      }
      get_student_invoice_lookup: {
        Args: { p_admission_number: string }
        Returns: Json
      }
      get_uploader_id_from_storage_path: {
        Args: { object_path: string }
        Returns: string
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      match_nursery_knowledge: {
        Args: {
          match_count: number
          match_threshold: number
          query_embedding: string
        }
        Returns: {
          content: string
          id: number
          similarity: number
        }[]
      }
      request_child_update: {
        Args: { p_message: string; p_student_id: string }
        Returns: number
      }
      set_child_photo: {
        Args: { p_path: string; p_student_id: string }
        Returns: undefined
      }
    }
    Enums: {
      event_status: "Parents notified" | "Scheduled" | "Draft" | "Planning"
      payment_method: "card" | "bank_transfer" | "cash" | "online_gateway"
      payment_status: "pending" | "paid" | "failed" | "refunded"
      staff_status: "Active" | "On leave" | "Inactive"
      user_role: "admin" | "staff" | "parent"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      event_status: ["Parents notified", "Scheduled", "Draft", "Planning"],
      payment_method: ["card", "bank_transfer", "cash", "online_gateway"],
      payment_status: ["pending", "paid", "failed", "refunded"],
      staff_status: ["Active", "On leave", "Inactive"],
      user_role: ["admin", "staff", "parent"],
    },
  },
} as const
