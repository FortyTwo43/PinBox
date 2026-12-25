export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: '17.1'
  }
  public: {
    Tables: {
      categories: {
        Row: {
          color: string
          created_at: string
          id: string
          name: string
          user_id: string
        }
        Insert: {
          color?: string
          created_at?: string
          id?: string
          name: string
          user_id?: string
        }
        Update: {
          color?: string
          created_at?: string
          id?: string
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      items: {
        Row: {
          category_id: string
          content: string
          created_at: string
          id: string
          image_path: string | null
          is_pinned: boolean
          user_id: string
        }
        Insert: {
          category_id: string
          content: string
          created_at?: string
          id?: string
          image_path?: string | null
          is_pinned?: boolean
          user_id?: string
        }
        Update: {
          category_id?: string
          content?: string
          created_at?: string
          id?: string
          image_path?: string | null
          is_pinned?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'items_category_id_fkey'
            columns: ['category_id']
            isOneToOne: false
            referencedRelation: 'categories'
            referencedColumns: ['id']
          },
        ]
      }
      messaging_connections: {
        Row: {
          active_category_id: string | null
          created_at: string
          external_chat_id: string
          external_username: string | null
          id: string
          provider: 'telegram' | 'whatsapp'
          updated_at: string
          user_id: string
        }
        Insert: {
          active_category_id?: string | null
          created_at?: string
          external_chat_id: string
          external_username?: string | null
          id?: string
          provider: 'telegram' | 'whatsapp'
          updated_at?: string
          user_id?: string
        }
        Update: {
          active_category_id?: string | null
          created_at?: string
          external_chat_id?: string
          external_username?: string | null
          id?: string
          provider?: 'telegram' | 'whatsapp'
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'messaging_connections_active_category_id_fkey'
            columns: ['active_category_id']
            isOneToOne: false
            referencedRelation: 'categories'
            referencedColumns: ['id']
          },
        ]
      }
      messaging_link_codes: {
        Row: {
          code: string
          created_at: string
          expires_at: string
          provider: 'telegram' | 'whatsapp'
          used_at: string | null
          user_id: string
        }
        Insert: {
          code: string
          created_at?: string
          expires_at: string
          provider: 'telegram' | 'whatsapp'
          used_at?: string | null
          user_id?: string
        }
        Update: {
          code?: string
          created_at?: string
          expires_at?: string
          provider?: 'telegram' | 'whatsapp'
          used_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

export type Category = Database['public']['Tables']['categories']['Row']
export type CategoryInsert = Database['public']['Tables']['categories']['Insert']
export type Item = Database['public']['Tables']['items']['Row']
export type ItemInsert = Database['public']['Tables']['items']['Insert']
export type MessagingConnection = Database['public']['Tables']['messaging_connections']['Row']
export type MessagingLinkCode = Database['public']['Tables']['messaging_link_codes']['Row']
