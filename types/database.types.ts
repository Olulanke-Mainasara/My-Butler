export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      admins: {
        Row: {
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          profile_picture: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          profile_picture?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          profile_picture?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      bookmarks: {
        Row: {
          created_at: string | null
          id: string
          target_id: string
          target_type: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          target_id: string
          target_type: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          target_id?: string
          target_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookmarks_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      brand_payouts: {
        Row: {
          account_name: string
          account_number: string
          bank_code: string
          bank_name: string
          brand_id: string
          commission_rate: number
          created_at: string
          subaccount_code: string
          updated_at: string
        }
        Insert: {
          account_name: string
          account_number: string
          bank_code: string
          bank_name: string
          brand_id: string
          commission_rate?: number
          created_at?: string
          subaccount_code: string
          updated_at?: string
        }
        Update: {
          account_name?: string
          account_number?: string
          bank_code?: string
          bank_name?: string
          brand_id?: string
          commission_rate?: number
          created_at?: string
          subaccount_code?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "brand_payouts_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: true
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
        ]
      }
      brands: {
        Row: {
          banner_image: string | null
          contact: string | null
          created_at: string
          delivery_fee: number
          description: string
          email: string
          id: string
          location: string | null
          name: string
          payouts_ready: boolean
          profile_picture: string | null
          status: string
          supabase_user_id: string
          updated_at: string | null
          url: string | null
        }
        Insert: {
          banner_image?: string | null
          contact?: string | null
          created_at?: string
          delivery_fee?: number
          description: string
          email: string
          id?: string
          location?: string | null
          name: string
          payouts_ready?: boolean
          profile_picture?: string | null
          status?: string
          supabase_user_id?: string
          updated_at?: string | null
          url?: string | null
        }
        Update: {
          banner_image?: string | null
          contact?: string | null
          created_at?: string
          delivery_fee?: number
          description?: string
          email?: string
          id?: string
          location?: string | null
          name?: string
          payouts_ready?: boolean
          profile_picture?: string | null
          status?: string
          supabase_user_id?: string
          updated_at?: string | null
          url?: string | null
        }
        Relationships: []
      }
      camera_pictures: {
        Row: {
          created_at: string
          full_path: string
          id: string
          image_url: string
          path: string
          user_id: string
        }
        Insert: {
          created_at?: string
          full_path?: string
          id?: string
          image_url?: string
          path?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          full_path?: string
          id?: string
          image_url?: string
          path?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "camera_pictures_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      cart: {
        Row: {
          added_at: string | null
          id: string
          item_id: string | null
          item_type: string | null
          quantity: number
          updated_at: string | null
          user_id: string
          variant_id: string | null
        }
        Insert: {
          added_at?: string | null
          id?: string
          item_id?: string | null
          item_type?: string | null
          quantity?: number
          updated_at?: string | null
          user_id?: string
          variant_id?: string | null
        }
        Update: {
          added_at?: string | null
          id?: string
          item_id?: string | null
          item_type?: string | null
          quantity?: number
          updated_at?: string | null
          user_id?: string
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cart_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cart_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          created_at: string | null
          description: string | null
          id: number
          name: string
          slug: string
          sort_order: number
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: number
          name: string
          slug: string
          sort_order?: number
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: number
          name?: string
          slug?: string
          sort_order?: number
          updated_at?: string | null
        }
        Relationships: []
      }
      chats: {
        Row: {
          created_at: string
          id: string
          messages: Json[]
          title: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          messages: Json[]
          title?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          messages?: Json[]
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chats_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      collections: {
        Row: {
          brand_id: string
          category: string | null
          category_id: number | null
          created_at: string
          description: string | null
          display_image: string | null
          id: string
          name: string
          slug: string
          updated_at: string | null
        }
        Insert: {
          brand_id?: string
          category?: string | null
          category_id?: number | null
          created_at?: string
          description?: string | null
          display_image?: string | null
          id?: string
          name: string
          slug: string
          updated_at?: string | null
        }
        Update: {
          brand_id?: string
          category?: string | null
          category_id?: number | null
          created_at?: string
          description?: string | null
          display_image?: string | null
          id?: string
          name?: string
          slug?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "collections_category_fkey"
            columns: ["category"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["name"]
          },
          {
            foreignKeyName: "collections_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lineups_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
        ]
      }
      customers: {
        Row: {
          created_at: string | null
          display_name: string
          email: string
          first_name: string
          id: string
          last_name: string
          location: string | null
          phone_no: string | null
          profile_picture: string | null
          supabase_user_id: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          display_name: string
          email: string
          first_name: string
          id?: string
          last_name: string
          location?: string | null
          phone_no?: string | null
          profile_picture?: string | null
          supabase_user_id?: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          display_name?: string
          email?: string
          first_name?: string
          id?: string
          last_name?: string
          location?: string | null
          phone_no?: string | null
          profile_picture?: string | null
          supabase_user_id?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      events: {
        Row: {
          admission_price: number | null
          brand_id: string
          capacity: number
          created_at: string
          description: string | null
          display_image: string | null
          duration_hours: number | null
          end_date: string | null
          exhibitor_count: number | null
          featured_speakers_description: string | null
          id: string
          is_virtual: boolean | null
          location: string | null
          parking_available: boolean | null
          registration_basis: string | null
          slug: string
          speakers: string | null
          start_date: string
          tickets_url: string | null
          title: string
          updated_at: string | null
          what_to_expect: string[]
        }
        Insert: {
          admission_price?: number | null
          brand_id?: string
          capacity?: number
          created_at?: string
          description?: string | null
          display_image?: string | null
          duration_hours?: number | null
          end_date?: string | null
          exhibitor_count?: number | null
          featured_speakers_description?: string | null
          id?: string
          is_virtual?: boolean | null
          location?: string | null
          parking_available?: boolean | null
          registration_basis?: string | null
          slug: string
          speakers?: string | null
          start_date: string
          tickets_url?: string | null
          title: string
          updated_at?: string | null
          what_to_expect?: string[]
        }
        Update: {
          admission_price?: number | null
          brand_id?: string
          capacity?: number
          created_at?: string
          description?: string | null
          display_image?: string | null
          duration_hours?: number | null
          end_date?: string | null
          exhibitor_count?: number | null
          featured_speakers_description?: string | null
          id?: string
          is_virtual?: boolean | null
          location?: string | null
          parking_available?: boolean | null
          registration_basis?: string | null
          slug?: string
          speakers?: string | null
          start_date?: string
          tickets_url?: string | null
          title?: string
          updated_at?: string | null
          what_to_expect?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "events_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
        ]
      }
      news: {
        Row: {
          author: string | null
          author_bio: string | null
          brand_id: string
          content: string
          created_at: string
          description: string | null
          display_image: string | null
          id: string
          reading_time_minutes: number | null
          slug: string
          tags: string[] | null
          title: string
          updated_at: string | null
        }
        Insert: {
          author?: string | null
          author_bio?: string | null
          brand_id?: string
          content: string
          created_at?: string
          description?: string | null
          display_image?: string | null
          id?: string
          reading_time_minutes?: number | null
          slug: string
          tags?: string[] | null
          title: string
          updated_at?: string | null
        }
        Update: {
          author?: string | null
          author_bio?: string | null
          brand_id?: string
          content?: string
          created_at?: string
          description?: string | null
          display_image?: string | null
          id?: string
          reading_time_minutes?: number | null
          slug?: string
          tags?: string[] | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "news_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          brand_id: string | null
          created_at: string | null
          id: string
          is_read: boolean | null
          message: string
          title: string
          type: string
          user_id: string | null
        }
        Insert: {
          brand_id?: string | null
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          message: string
          title: string
          type: string
          user_id?: string | null
        }
        Update: {
          brand_id?: string | null
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          message?: string
          title?: string
          type?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notifications_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          brand_id: string
          commission_amount: number | null
          created_at: string
          id: string
          order_id: string
          product_id: string
          product_name: string
          quantity: number
          refund_id: string | null
          status: string
          unit_price: number
          variant_id: string | null
          variant_label: string | null
          vendor_amount: number | null
        }
        Insert: {
          brand_id: string
          commission_amount?: number | null
          created_at?: string
          id?: string
          order_id: string
          product_id: string
          product_name: string
          quantity: number
          refund_id?: string | null
          status?: string
          unit_price: number
          variant_id?: string | null
          variant_label?: string | null
          vendor_amount?: number | null
        }
        Update: {
          brand_id?: string
          commission_amount?: number | null
          created_at?: string
          id?: string
          order_id?: string
          product_id?: string
          product_name?: string
          quantity?: number
          refund_id?: string | null
          status?: string
          unit_price?: number
          variant_id?: string | null
          variant_label?: string | null
          vendor_amount?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "order_items_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_refund_id_fkey"
            columns: ["refund_id"]
            isOneToOne: false
            referencedRelation: "refunds"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      order_split_plans: {
        Row: {
          created_at: string
          order_id: string
          plan: Json
        }
        Insert: {
          created_at?: string
          order_id: string
          plan: Json
        }
        Update: {
          created_at?: string
          order_id?: string
          plan?: Json
        }
        Relationships: [
          {
            foreignKeyName: "order_split_plans_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          amount_paid: number | null
          created_at: string
          customer_id: string
          delivery_amount: number | null
          delivery_by_brand: Json
          id: string
          paid_at: string | null
          paystack_reference: string | null
          review_reason: string | null
          reviewed_at: string | null
          shipping_address: Json | null
          status: string
          subtotal_amount: number | null
          total_amount: number
          updated_at: string
        }
        Insert: {
          amount_paid?: number | null
          created_at?: string
          customer_id: string
          delivery_amount?: number | null
          delivery_by_brand?: Json
          id?: string
          paid_at?: string | null
          paystack_reference?: string | null
          review_reason?: string | null
          reviewed_at?: string | null
          shipping_address?: Json | null
          status?: string
          subtotal_amount?: number | null
          total_amount: number
          updated_at?: string
        }
        Update: {
          amount_paid?: number | null
          created_at?: string
          customer_id?: string
          delivery_amount?: number | null
          delivery_by_brand?: Json
          id?: string
          paid_at?: string | null
          paystack_reference?: string | null
          review_reason?: string | null
          reviewed_at?: string | null
          shipping_address?: Json | null
          status?: string
          subtotal_amount?: number | null
          total_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_splits: {
        Row: {
          brand_id: string
          commission_amount: number
          created_at: string | null
          delivery_amount: number
          gross_amount: number
          id: string
          net_amount: number
          order_id: string
          subaccount_code: string
        }
        Insert: {
          brand_id: string
          commission_amount: number
          created_at?: string | null
          delivery_amount?: number
          gross_amount: number
          id?: string
          net_amount: number
          order_id: string
          subaccount_code: string
        }
        Update: {
          brand_id?: string
          commission_amount?: number
          created_at?: string | null
          delivery_amount?: number
          gross_amount?: number
          id?: string
          net_amount?: number
          order_id?: string
          subaccount_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_splits_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_splits_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      product_variants: {
        Row: {
          color: string | null
          created_at: string | null
          id: string
          price_override: number | null
          product_id: string
          size: string | null
          sku: string | null
          stock_quantity: number
          updated_at: string | null
        }
        Insert: {
          color?: string | null
          created_at?: string | null
          id?: string
          price_override?: number | null
          product_id: string
          size?: string | null
          sku?: string | null
          stock_quantity?: number
          updated_at?: string | null
        }
        Update: {
          color?: string | null
          created_at?: string | null
          id?: string
          price_override?: number | null
          product_id?: string
          size?: string | null
          sku?: string | null
          stock_quantity?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          brand_id: string
          category_id: number
          collection_id: string | null
          created_at: string
          description: string
          features: string[]
          free_shipping: boolean | null
          id: string
          name: string
          price: number
          product_images: string[] | null
          rating: number | null
          return_days: number | null
          reviews_count: number | null
          slug: string
          specifications: Json
          stock_quantity: number
          updated_at: string | null
          warranty_years: number | null
        }
        Insert: {
          brand_id?: string
          category_id: number
          collection_id?: string | null
          created_at?: string
          description: string
          features: string[]
          free_shipping?: boolean | null
          id?: string
          name: string
          price: number
          product_images?: string[] | null
          rating?: number | null
          return_days?: number | null
          reviews_count?: number | null
          slug: string
          specifications: Json
          stock_quantity?: number
          updated_at?: string | null
          warranty_years?: number | null
        }
        Update: {
          brand_id?: string
          category_id?: number
          collection_id?: string | null
          created_at?: string
          description?: string
          features?: string[]
          free_shipping?: boolean | null
          id?: string
          name?: string
          price?: number
          product_images?: string[] | null
          rating?: number | null
          return_days?: number | null
          reviews_count?: number | null
          slug?: string
          specifications?: Json
          stock_quantity?: number
          updated_at?: string | null
          warranty_years?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "items_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
        ]
      }
      refunds: {
        Row: {
          amount: number
          approved_at: string | null
          approved_by: string | null
          attempt: number
          brand_id: string | null
          brand_share_amount: number
          created_at: string
          id: string
          includes_delivery: boolean
          order_id: string
          paystack_refund_id: string | null
          reason: string
          status: string
        }
        Insert: {
          amount: number
          approved_at?: string | null
          approved_by?: string | null
          attempt?: number
          brand_id?: string | null
          brand_share_amount?: number
          created_at?: string
          id?: string
          includes_delivery?: boolean
          order_id: string
          paystack_refund_id?: string | null
          reason: string
          status?: string
        }
        Update: {
          amount?: number
          approved_at?: string | null
          approved_by?: string | null
          attempt?: number
          brand_id?: string | null
          brand_share_amount?: number
          created_at?: string
          id?: string
          includes_delivery?: boolean
          order_id?: string
          paystack_refund_id?: string | null
          reason?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "refunds_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refunds_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          created_at: string | null
          id: number
          product_id: string
          rating: number | null
          review_text: string | null
          reviewer_name: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: number
          product_id: string
          rating?: number | null
          review_text?: string | null
          reviewer_name: string
          user_id?: string
        }
        Update: {
          created_at?: string | null
          id?: number
          product_id?: string
          rating?: number | null
          review_text?: string | null
          reviewer_name?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      abandon_order: { Args: { _order_id: string }; Returns: undefined }
      cancel_order_items: { Args: { _item_ids: string[] }; Returns: string }
      claim_refund_attempt: { Args: { _refund_id: string }; Returns: string }
      confirm_order_payment: {
        Args: {
          _amount_kobo: number
          _currency: string
          _paid_at: string
          _reference: string
        }
        Returns: string
      }
      create_admin_review_refund: {
        Args: { _order_id: string }
        Returns: string
      }
      create_checkout_order: {
        Args: { _address: Json; _customer_id: string }
        Returns: Json
      }
      mark_order_reviewed: { Args: { _order_id: string }; Returns: undefined }
      sells_into_order: { Args: { _order_id: string }; Returns: boolean }
      set_brand_delivery_fee: { Args: { _fee: number }; Returns: undefined }
      set_refund_status: {
        Args: {
          _approved_by?: string
          _paystack_refund_id?: string
          _refund_id: string
          _status: string
        }
        Returns: undefined
      }
      toggle_bookmark: {
        Args: { _target_id: string; _target_type: string }
        Returns: string
      }
      toggle_cart: {
        Args: {
          _item_id: string
          _item_type: string
          _quantity: number
          _variant_id?: string
        }
        Returns: string
      }
      update_brand_details: {
        Args: {
          _contact: string
          _description: string
          _email: string
          _location: string
          _name: string
          _profile_picture: string
          _supabase_user_id: string
          _url: string
        }
        Returns: undefined
      }
      update_brand_status: {
        Args: { _brand_id: string; _status: string }
        Returns: undefined
      }
      update_customer_details: {
        Args: {
          _display_name: string
          _email: string
          _location: string
          _profile_picture: string
          _supabase_user_id: string
        }
        Returns: undefined
      }
      update_order_item_status: {
        Args: { _item_id: string; _status: string }
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const

