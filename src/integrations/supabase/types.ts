export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      clinical_documents: {
        Row: {
          id: string
          user_id: string
          created_at: string
          patient_id: string
          kind: string
          title: string
          content: string
          data: Json
          document_date: string
          released_to_patient: boolean
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          created_at?: string
          patient_id: string
          kind: string
          title: string
          content?: string
          data?: Json
          document_date?: string
          released_to_patient?: boolean
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          created_at?: string
          patient_id?: string
          kind?: string
          title?: string
          content?: string
          data?: Json
          document_date?: string
          released_to_patient?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "clinical_documents_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      document_templates: {
        Row: {
          id: string
          user_id: string
          created_at: string
          kind: string
          name: string
          content: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          created_at?: string
          kind: string
          name: string
          content?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          created_at?: string
          kind?: string
          name?: string
          content?: string
          updated_at?: string
        }
        Relationships: [
        ]
      }
      goal_checkins: {
        Row: {
          id: string
          user_id: string
          created_at: string
          goal_id: string
          checkin_date: string
        }
        Insert: {
          id?: string
          user_id: string
          created_at?: string
          goal_id: string
          checkin_date: string
        }
        Update: {
          id?: string
          user_id?: string
          created_at?: string
          goal_id?: string
          checkin_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "goal_checkins_goal_id_fkey"
            columns: ["goal_id"]
            isOneToOne: false
            referencedRelation: "patient_goals"
            referencedColumns: ["id"]
          },
        ]
      }
      lab_results: {
        Row: {
          id: string
          user_id: string
          created_at: string
          patient_id: string
          collected_at: string
          laboratory: string | null
          results: Json
          notes: string | null
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          created_at?: string
          patient_id: string
          collected_at?: string
          laboratory?: string | null
          results?: Json
          notes?: string | null
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          created_at?: string
          patient_id?: string
          collected_at?: string
          laboratory?: string | null
          results?: Json
          notes?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lab_results_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_goals: {
        Row: {
          id: string
          user_id: string
          created_at: string
          patient_id: string
          name: string
          description: string | null
          start_date: string
          end_date: string
          frequency: number
          weekdays: number[]
          released_to_patient: boolean
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          created_at?: string
          patient_id: string
          name: string
          description?: string | null
          start_date?: string
          end_date: string
          frequency?: number
          weekdays?: number[]
          released_to_patient?: boolean
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          created_at?: string
          patient_id?: string
          name?: string
          description?: string | null
          start_date?: string
          end_date?: string
          frequency?: number
          weekdays?: number[]
          released_to_patient?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "patient_goals_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      pregnancies: {
        Row: {
          id: string
          user_id: string
          created_at: string
          patient_id: string
          pre_weight_kg: number
          height_cm: number
          lmp: string
          pregnancy_type: string
          energy_addition_kcal: number | null
          notes: string | null
          finished_at: string | null
          released_to_patient: boolean
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          created_at?: string
          patient_id: string
          pre_weight_kg: number
          height_cm: number
          lmp: string
          pregnancy_type?: string
          energy_addition_kcal?: number | null
          notes?: string | null
          finished_at?: string | null
          released_to_patient?: boolean
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          created_at?: string
          patient_id?: string
          pre_weight_kg?: number
          height_cm?: number
          lmp?: string
          pregnancy_type?: string
          energy_addition_kcal?: number | null
          notes?: string | null
          finished_at?: string | null
          released_to_patient?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pregnancies_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      pregnancy_weeks: {
        Row: {
          id: string
          user_id: string
          created_at: string
          pregnancy_id: string
          week: number
          measured_at: string
          weight_kg: number | null
          triceps_mm: number | null
          arm_cm: number | null
        }
        Insert: {
          id?: string
          user_id: string
          created_at?: string
          pregnancy_id: string
          week: number
          measured_at?: string
          weight_kg?: number | null
          triceps_mm?: number | null
          arm_cm?: number | null
        }
        Update: {
          id?: string
          user_id?: string
          created_at?: string
          pregnancy_id?: string
          week?: number
          measured_at?: string
          weight_kg?: number | null
          triceps_mm?: number | null
          arm_cm?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "pregnancy_weeks_pregnancy_id_fkey"
            columns: ["pregnancy_id"]
            isOneToOne: false
            referencedRelation: "pregnancies"
            referencedColumns: ["id"]
          },
        ]
      }
      questionnaire_responses: {
        Row: {
          id: string
          user_id: string
          created_at: string
          patient_id: string
          questionnaire_key: string
          name: string
          answers: Json
          definition: Json | null
          score: number | null
          result_label: string | null
          result_level: string | null
          notes: string | null
          applied_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          created_at?: string
          patient_id: string
          questionnaire_key: string
          name: string
          answers?: Json
          definition?: Json | null
          score?: number | null
          result_label?: string | null
          result_level?: string | null
          notes?: string | null
          applied_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          created_at?: string
          patient_id?: string
          questionnaire_key?: string
          name?: string
          answers?: Json
          definition?: Json | null
          score?: number | null
          result_label?: string | null
          result_level?: string | null
          notes?: string | null
          applied_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "questionnaire_responses_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      questionnaire_templates: {
        Row: {
          id: string
          user_id: string
          created_at: string
          name: string
          description: string | null
          questions: Json
          bands: Json
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          created_at?: string
          name: string
          description?: string | null
          questions?: Json
          bands?: Json
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          created_at?: string
          name?: string
          description?: string | null
          questions?: Json
          bands?: Json
          updated_at?: string
        }
        Relationships: [
        ]
      }
      diary_messages: {
        Row: {
          id: string
          user_id: string
          created_at: string
          entry_id: string
          author: string
          body: string
        }
        Insert: {
          id?: string
          user_id: string
          created_at?: string
          entry_id: string
          author: string
          body: string
        }
        Update: {
          id?: string
          user_id?: string
          created_at?: string
          entry_id?: string
          author?: string
          body?: string
        }
        Relationships: [
          {
            foreignKeyName: "diary_messages_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "food_diary_entries"
            referencedColumns: ["id"]
          },
        ]
      }
      food_diary_entries: {
        Row: {
          id: string
          user_id: string
          created_at: string
          patient_id: string
          eaten_at: string
          meal: string
          comment: string | null
          photo_path: string | null
          reaction: string | null
          reacted_at: string | null
        }
        Insert: {
          id?: string
          user_id: string
          created_at?: string
          patient_id: string
          eaten_at?: string
          meal: string
          comment?: string | null
          photo_path?: string | null
          reaction?: string | null
          reacted_at?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          created_at?: string
          patient_id?: string
          eaten_at?: string
          meal?: string
          comment?: string | null
          photo_path?: string | null
          reaction?: string | null
          reacted_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "food_diary_entries_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_portals: {
        Row: {
          id: string
          user_id: string
          created_at: string
          patient_id: string
          access_token: string
          is_active: boolean
          diary_enabled: boolean
          last_access_at: string | null
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          created_at?: string
          patient_id: string
          access_token?: string
          is_active?: boolean
          diary_enabled?: boolean
          last_access_at?: string | null
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          created_at?: string
          patient_id?: string
          access_token?: string
          is_active?: boolean
          diary_enabled?: boolean
          last_access_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "patient_portals_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_usage_log: {
        Row: {
          id: string
          user_id: string
          task: string
          patient_id: string | null
          model: string | null
          tokens_in: number | null
          tokens_out: number | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          task: string
          patient_id?: string | null
          model?: string | null
          tokens_in?: number | null
          tokens_out?: number | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          task?: string
          patient_id?: string | null
          model?: string | null
          tokens_in?: number | null
          tokens_out?: number | null
          created_at?: string
        }
        Relationships: []
      }
      meal_templates: {
        Row: {
          id: string
          user_id: string
          created_at: string
          updated_at: string
          kind: string
          name: string
          method: string | null
          payload: Json
        }
        Insert: {
          id?: string
          user_id: string
          created_at?: string
          updated_at?: string
          kind: string
          name: string
          method?: string | null
          payload: Json
        }
        Update: {
          id?: string
          user_id?: string
          created_at?: string
          updated_at?: string
          kind?: string
          name?: string
          method?: string | null
          payload?: Json
        }
        Relationships: []
      }
      recipes: {
        Row: {
          id: string
          user_id: string
          created_at: string
          updated_at: string
          name: string
          kind: string
          unit: string
          servings: number
          final_weight: number | null
          ingredients: Json
          measures: Json
          instructions: string
          category: string | null
          share_code: string
        }
        Insert: {
          id?: string
          user_id: string
          created_at?: string
          updated_at?: string
          name: string
          kind?: string
          unit?: string
          servings?: number
          final_weight?: number | null
          ingredients?: Json
          measures?: Json
          instructions?: string
          category?: string | null
          share_code?: string
        }
        Update: {
          id?: string
          user_id?: string
          created_at?: string
          updated_at?: string
          name?: string
          kind?: string
          unit?: string
          servings?: number
          final_weight?: number | null
          ingredients?: Json
          measures?: Json
          instructions?: string
          category?: string | null
          share_code?: string
        }
        Relationships: []
      }
      custom_foods: {
        Row: {
          id: string
          user_id: string
          name: string
          category: string
          unit: string
          nutrients: Json
          created_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          user_id: string
          name: string
          category?: string
          unit?: string
          nutrients?: Json
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          name?: string
          category?: string
          unit?: string
          nutrients?: Json
          created_at?: string
          updated_at?: string
        }
        Relationships: [
        ]
      }
      food_measures: {
        Row: {
          id: string
          user_id: string
          food_key: string
          name: string
          grams: number
          created_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          user_id: string
          food_key: string
          name: string
          grams: number
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          food_key?: string
          name?: string
          grams?: number
          created_at?: string
        }
        Relationships: [
        ]
      }
      meal_plans: {
        Row: {
          id: string
          user_id: string
          patient_id: string
          name: string
          method: string
          planned_at: string
          energy_calculation_id: string | null
          targets: Json
          meals: Json
          guidance: string | null
          released_to_patient: boolean
          created_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          user_id: string
          patient_id: string
          name?: string
          method?: string
          planned_at?: string
          energy_calculation_id?: string | null
          targets?: Json
          meals?: Json
          guidance?: string | null
          released_to_patient?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          patient_id?: string
          name?: string
          method?: string
          planned_at?: string
          energy_calculation_id?: string | null
          targets?: Json
          meals?: Json
          guidance?: string | null
          released_to_patient?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meal_plans_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meal_plans_energy_calculation_id_fkey"
            columns: ["energy_calculation_id"]
            isOneToOne: false
            referencedRelation: "energy_calculations"
            referencedColumns: ["id"]
          },
        ]
      }
      anthropometric_assessments: {
        Row: {
          id: string
          user_id: string
          patient_id: string
          assessed_at: string
          kind: string
          protocol: string
          density_equation: string
          measures: Json
          results: Json
          notes: string | null
          released_to_patient: boolean
          created_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          user_id: string
          patient_id: string
          assessed_at?: string
          kind?: string
          protocol?: string
          density_equation?: string
          measures?: Json
          results?: Json
          notes?: string | null
          released_to_patient?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          patient_id?: string
          assessed_at?: string
          kind?: string
          protocol?: string
          density_equation?: string
          measures?: Json
          results?: Json
          notes?: string | null
          released_to_patient?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "anthropometric_assessments_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      consultations: {
        Row: {
          id: string
          user_id: string
          patient_id: string
          consulted_at: string
          kind: string
          notes: string | null
          created_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          user_id: string
          patient_id: string
          consulted_at?: string
          kind?: string
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          patient_id?: string
          consulted_at?: string
          kind?: string
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "consultations_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      energy_calculations: {
        Row: {
          id: string
          user_id: string
          patient_id: string
          name: string
          calculated_at: string
          formula: string
          inputs: Json
          bmr_kcal: number | null
          tee_kcal: number | null
          results: Json
          created_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          user_id: string
          patient_id: string
          name?: string
          calculated_at?: string
          formula?: string
          inputs?: Json
          bmr_kcal?: number | null
          tee_kcal?: number | null
          results?: Json
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          patient_id?: string
          name?: string
          calculated_at?: string
          formula?: string
          inputs?: Json
          bmr_kcal?: number | null
          tee_kcal?: number | null
          results?: Json
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "energy_calculations_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      custom_follow_up_configs: {
        Row: {
          created_at: string
          days_after: number
          id: string
          label: string
          step_name: string
          step_order: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          days_after?: number
          id?: string
          label: string
          step_name: string
          step_order?: number
          user_id: string
        }
        Update: {
          created_at?: string
          days_after?: number
          id?: string
          label?: string
          step_name?: string
          step_order?: number
          user_id?: string
        }
        Relationships: []
      }
      follow_up_steps: {
        Row: {
          created_at: string
          due_date: string
          id: string
          notes: string | null
          patient_id: string
          sent_at: string | null
          status: Database["public"]["Enums"]["step_status"]
          step_name: string
          step_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          due_date: string
          id?: string
          notes?: string | null
          patient_id: string
          sent_at?: string | null
          status?: Database["public"]["Enums"]["step_status"]
          step_name: string
          step_order: number
        }
        Update: {
          created_at?: string
          due_date?: string
          id?: string
          notes?: string | null
          patient_id?: string
          sent_at?: string | null
          status?: Database["public"]["Enums"]["step_status"]
          step_name?: string
          step_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "follow_up_steps_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      message_templates: {
        Row: {
          created_at: string
          id: string
          step_name: string
          template_text: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          step_name: string
          template_text: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          step_name?: string
          template_text?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      packages: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          num_consultations: number
          price: number | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
          num_consultations?: number
          price?: number | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          num_consultations?: number
          price?: number | null
          user_id?: string | null
        }
        Relationships: []
      }
      patients: {
        Row: {
          document_number: string | null
          birth_date: string | null
          clinical_notes: string | null
          height_cm: number | null
          objective: string | null
          sex: string | null
          created_at: string
          email: string | null
          first_consultation_date: string
          id: string
          installments: number | null
          name: string
          package_id: string | null
          package_type: Database["public"]["Enums"]["package_type"]
          payment_method: string | null
          payment_status: Database["public"]["Enums"]["payment_status"]
          phone: string
          status: Database["public"]["Enums"]["patient_status"]
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          document_number?: string | null
          birth_date?: string | null
          clinical_notes?: string | null
          height_cm?: number | null
          objective?: string | null
          sex?: string | null
          created_at?: string
          email?: string | null
          first_consultation_date: string
          id?: string
          installments?: number | null
          name: string
          package_id?: string | null
          package_type?: Database["public"]["Enums"]["package_type"]
          payment_method?: string | null
          payment_status?: Database["public"]["Enums"]["payment_status"]
          phone: string
          status?: Database["public"]["Enums"]["patient_status"]
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          document_number?: string | null
          birth_date?: string | null
          clinical_notes?: string | null
          height_cm?: number | null
          objective?: string | null
          sex?: string | null
          created_at?: string
          email?: string | null
          first_consultation_date?: string
          id?: string
          installments?: number | null
          name?: string
          package_id?: string | null
          package_type?: Database["public"]["Enums"]["package_type"]
          payment_method?: string | null
          payment_status?: Database["public"]["Enums"]["payment_status"]
          phone?: string
          status?: Database["public"]["Enums"]["patient_status"]
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "patients_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          clinic_phone: string | null
          clinic_address: string | null
          professional_document: string | null
          professional_council: string | null
          avatar_url: string | null
          created_at: string
          email: string | null
          free_access_until: string | null
          full_name: string | null
          id: string
          theme: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          clinic_phone?: string | null
          clinic_address?: string | null
          professional_document?: string | null
          professional_council?: string | null
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          free_access_until?: string | null
          full_name?: string | null
          id: string
          theme?: string
          updated_at?: string
        }
        Update: {
          clinic_phone?: string | null
          clinic_address?: string | null
          professional_document?: string | null
          professional_council?: string | null
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          free_access_until?: string | null
          full_name?: string | null
          id?: string
          theme?: string
          updated_at?: string
        }
        Relationships: []
      }
      reservation_forms: {
        Row: {
          created_at: string
          display_name: string
          id: string
          invitation: string
          is_active: boolean
          public_token: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name: string
          id?: string
          invitation?: string
          is_active?: boolean
          public_token?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
          invitation?: string
          is_active?: boolean
          public_token?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reservation_forms_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reservation_requests: {
        Row: {
          attendance_preference: string
          city: string | null
          consent: boolean
          consent_at: string
          consent_version: string
          contact_availability: string
          created_at: string
          id: string
          name: string
          notes: string
          objective: string | null
          phone: string
          reservation_form_id: string
          status: string
          submission_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attendance_preference?: string
          city?: string | null
          consent: boolean
          consent_at?: string
          consent_version?: string
          contact_availability?: string
          created_at?: string
          id?: string
          name: string
          notes?: string
          objective?: string | null
          phone: string
          reservation_form_id: string
          status?: string
          submission_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          attendance_preference?: string
          city?: string | null
          consent?: boolean
          consent_at?: string
          consent_version?: string
          contact_availability?: string
          created_at?: string
          id?: string
          name?: string
          notes?: string
          objective?: string | null
          phone?: string
          reservation_form_id?: string
          status?: string
          submission_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reservation_requests_reservation_form_id_user_id_fkey"
            columns: ["reservation_form_id", "user_id"]
            isOneToOne: false
            referencedRelation: "reservation_forms"
            referencedColumns: ["id", "user_id"]
          },
          {
            foreignKeyName: "reservation_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          cancel_at_period_end: boolean | null
          created_at: string | null
          current_period_end: string | null
          current_period_start: string | null
          environment: string
          id: string
          price_id: string
          product_id: string
          status: string
          stripe_customer_id: string
          stripe_subscription_id: string
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cancel_at_period_end?: boolean | null
          created_at?: string | null
          current_period_end?: string | null
          current_period_start?: string | null
          environment?: string
          id?: string
          price_id: string
          product_id: string
          status?: string
          stripe_customer_id: string
          stripe_subscription_id: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          cancel_at_period_end?: boolean | null
          created_at?: string | null
          current_period_end?: string | null
          current_period_start?: string | null
          environment?: string
          id?: string
          price_id?: string
          product_id?: string
          status?: string
          stripe_customer_id?: string
          stripe_subscription_id?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      import_recipe_by_code: {
        Args: { p_code: string }
        Returns: string
      }
      get_all_profiles: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar_url: string | null
          created_at: string
          email: string | null
          free_access_until: string | null
          full_name: string | null
          id: string
          theme: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "profiles"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      has_active_subscription: {
        Args: { check_env?: string; user_uuid: string }
        Returns: boolean
      }
      has_platform_access: {
        Args: { check_env?: string; user_uuid: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      submit_reservation: {
        Args: { p_payload: Json; p_submission_id: string; p_token: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "user"
      package_type: "avulsa" | "pacote"
      patient_status: "ativo" | "finalizado" | "reagendado"
      payment_status: "pendente" | "pago" | "atrasado"
      step_status: "pendente" | "enviado" | "atrasado"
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
      app_role: ["admin", "user"],
      package_type: ["avulsa", "pacote"],
      patient_status: ["ativo", "finalizado", "reagendado"],
      payment_status: ["pendente", "pago", "atrasado"],
      step_status: ["pendente", "enviado", "atrasado"],
    },
  },
} as const
