
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: '17.2'
  }
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "ai_credit_weights": {
                  Row: {
                    "action": string,"credits": number
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"credits": number
                  }
                  Update: {
                    "action"?: string,"credits"?: number
                  }
                  Relationships: [
                    
                  ]
                },"ai_usage": {
                  Row: {
                    "action": string,"batch": boolean,"cache_read_tokens": number | null,"cache_write_tokens": number | null,"created_at": string,"credits": number,"id": number,"input_tokens": number,"model": string,"output_tokens": number,"project_id": string | null,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"batch"?: boolean,"cache_read_tokens"?: number | null,"cache_write_tokens"?: number | null,"created_at"?: string,"credits"?: number,"id"?: never,"input_tokens"?: number,"model": string,"output_tokens"?: number,"project_id"?: string | null,"user_id"?: string | null
                  }
                  Update: {
                    "action"?: string,"batch"?: boolean,"cache_read_tokens"?: number | null,"cache_write_tokens"?: number | null,"created_at"?: string,"credits"?: number,"id"?: never,"input_tokens"?: number,"model"?: string,"output_tokens"?: number,"project_id"?: string | null,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "ai_usage_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ai_usage_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"api_keys": {
                  Row: {
                    "created_at": string,"id": string,"key_hash": string,"last_used_at": string | null,"name": string,"prefix": string,"project_ids": (string)[] | null,"rate_window_count": number,"rate_window_start": string,"revoked_at": string | null,"scope": Database["public"]['Enums']["api_key_scope"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"key_hash": string,"last_used_at"?: string | null,"name": string,"prefix": string,"project_ids"?: (string)[] | null,"rate_window_count"?: number,"rate_window_start"?: string,"revoked_at"?: string | null,"scope"?: Database["public"]['Enums']["api_key_scope"],"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"key_hash"?: string,"last_used_at"?: string | null,"name"?: string,"prefix"?: string,"project_ids"?: (string)[] | null,"rate_window_count"?: number,"rate_window_start"?: string,"revoked_at"?: string | null,"scope"?: Database["public"]['Enums']["api_key_scope"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "api_keys_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"assets": {
                  Row: {
                    "auto_append": boolean,"channel_id": string | null,"created_at": string,"created_by": string | null,"id": string,"kind": Database["public"]['Enums']["asset_kind"],"mime_type": string | null,"name": string,"project_id": string,"size_bytes": number | null,"storage_path": string | null,"text_value": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "auto_append"?: boolean,"channel_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"id"?: string,"kind": Database["public"]['Enums']["asset_kind"],"mime_type"?: string | null,"name": string,"project_id": string,"size_bytes"?: number | null,"storage_path"?: string | null,"text_value"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "auto_append"?: boolean,"channel_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"id"?: string,"kind"?: Database["public"]['Enums']["asset_kind"],"mime_type"?: string | null,"name"?: string,"project_id"?: string,"size_bytes"?: number | null,"storage_path"?: string | null,"text_value"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "assets_channel_same_project_fkey"
      columns: ["channel_id","project_id"]
isOneToOne: false
      referencedRelation: "channels"
      referencedColumns: ["id","project_id"]
    },{
      foreignKeyName: "assets_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "assets_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"autopilot_batches": {
                  Row: {
                    "batch_id": string,"collected_at": string | null,"id": string,"kind": string,"outcome": Json | null,"project_id": string,"requests": NonNullable<Json>,"status": string,"submitted_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "batch_id": string,"collected_at"?: string | null,"id"?: string,"kind"?: string,"outcome"?: Json | null,"project_id": string,"requests": NonNullable<Json>,"status"?: string,"submitted_at"?: string
                  }
                  Update: {
                    "batch_id"?: string,"collected_at"?: string | null,"id"?: string,"kind"?: string,"outcome"?: Json | null,"project_id"?: string,"requests"?: NonNullable<Json>,"status"?: string,"submitted_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "autopilot_batches_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"brand_autopilot": {
                  Row: {
                    "created_at": string,"enabled": boolean,"last_review_at": string | null,"last_run_at": string | null,"last_summary": Json | null,"next_run_at": string,"project_id": string,"run_requested_at": string | null,"running_since": string | null,"updated_at": string,"weekly_budget_actions": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"enabled"?: boolean,"last_review_at"?: string | null,"last_run_at"?: string | null,"last_summary"?: Json | null,"next_run_at"?: string,"project_id": string,"run_requested_at"?: string | null,"running_since"?: string | null,"updated_at"?: string,"weekly_budget_actions"?: number
                  }
                  Update: {
                    "created_at"?: string,"enabled"?: boolean,"last_review_at"?: string | null,"last_run_at"?: string | null,"last_summary"?: Json | null,"next_run_at"?: string,"project_id"?: string,"run_requested_at"?: string | null,"running_since"?: string | null,"updated_at"?: string,"weekly_budget_actions"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "brand_autopilot_project_id_fkey"
      columns: ["project_id"]
isOneToOne: true
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"brand_profiles": {
                  Row: {
                    "attributes": string | null,"audience_demographics": string | null,"audience_goals": string | null,"audience_pains": string | null,"audience_psychographics": string | null,"character": string | null,"emotional_benefits": string | null,"essence": string | null,"kpi": string | null,"languages": (Database["public"]['Enums']["content_language"])[],"main_goal": string | null,"message": string | null,"onboarding_path": Database["public"]['Enums']["onboarding_path"] | null,"project_id": string,"publishing_rhythm": string | null,"rational_benefits": string | null,"updated_at": string,"usp": string | null,"values": (string)[],"voice_samples": (string)[]
                  }
                  ComputedFields: never
                  Insert: {
                    "attributes"?: string | null,"audience_demographics"?: string | null,"audience_goals"?: string | null,"audience_pains"?: string | null,"audience_psychographics"?: string | null,"character"?: string | null,"emotional_benefits"?: string | null,"essence"?: string | null,"kpi"?: string | null,"languages"?: (Database["public"]['Enums']["content_language"])[],"main_goal"?: string | null,"message"?: string | null,"onboarding_path"?: Database["public"]['Enums']["onboarding_path"] | null,"project_id": string,"publishing_rhythm"?: string | null,"rational_benefits"?: string | null,"updated_at"?: string,"usp"?: string | null,"values"?: (string)[],"voice_samples"?: (string)[]
                  }
                  Update: {
                    "attributes"?: string | null,"audience_demographics"?: string | null,"audience_goals"?: string | null,"audience_pains"?: string | null,"audience_psychographics"?: string | null,"character"?: string | null,"emotional_benefits"?: string | null,"essence"?: string | null,"kpi"?: string | null,"languages"?: (Database["public"]['Enums']["content_language"])[],"main_goal"?: string | null,"message"?: string | null,"onboarding_path"?: Database["public"]['Enums']["onboarding_path"] | null,"project_id"?: string,"publishing_rhythm"?: string | null,"rational_benefits"?: string | null,"updated_at"?: string,"usp"?: string | null,"values"?: (string)[],"voice_samples"?: (string)[]
                  }
                  Relationships: [
                    {
      foreignKeyName: "brand_profiles_project_id_fkey"
      columns: ["project_id"]
isOneToOne: true
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"brand_rules": {
                  Row: {
                    "created_at": string,"evidence": string | null,"id": string,"item_id": string | null,"kind": Database["public"]['Enums']["rule_kind"],"project_id": string,"source": Database["public"]['Enums']["rule_source"],"status": Database["public"]['Enums']["rule_status"],"text": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"evidence"?: string | null,"id"?: string,"item_id"?: string | null,"kind"?: Database["public"]['Enums']["rule_kind"],"project_id": string,"source"?: Database["public"]['Enums']["rule_source"],"status"?: Database["public"]['Enums']["rule_status"],"text": string
                  }
                  Update: {
                    "created_at"?: string,"evidence"?: string | null,"id"?: string,"item_id"?: string | null,"kind"?: Database["public"]['Enums']["rule_kind"],"project_id"?: string,"source"?: Database["public"]['Enums']["rule_source"],"status"?: Database["public"]['Enums']["rule_status"],"text"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "brand_rules_item_same_project_fkey"
      columns: ["item_id","project_id"]
isOneToOne: false
      referencedRelation: "content_items"
      referencedColumns: ["id","project_id"]
    },{
      foreignKeyName: "brand_rules_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"campaigns": {
                  Row: {
                    "created_at": string,"details": string | null,"id": string,"name": string,"project_id": string,"starts_at": string,"status": Database["public"]['Enums']["campaign_status"],"type": Database["public"]['Enums']["campaign_type"]
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"details"?: string | null,"id"?: string,"name": string,"project_id": string,"starts_at": string,"status"?: Database["public"]['Enums']["campaign_status"],"type"?: Database["public"]['Enums']["campaign_type"]
                  }
                  Update: {
                    "created_at"?: string,"details"?: string | null,"id"?: string,"name"?: string,"project_id"?: string,"starts_at"?: string,"status"?: Database["public"]['Enums']["campaign_status"],"type"?: Database["public"]['Enums']["campaign_type"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "campaigns_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"channel_slots": {
                  Row: {
                    "at": string,"channel_id": string,"created_at": string,"project_id": string,"weekday": number
                  }
                  ComputedFields: never
                  Insert: {
                    "at": string,"channel_id": string,"created_at"?: string,"project_id": string,"weekday": number
                  }
                  Update: {
                    "at"?: string,"channel_id"?: string,"created_at"?: string,"project_id"?: string,"weekday"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "channel_slots_channel_same_project_fkey"
      columns: ["channel_id","project_id"]
isOneToOne: false
      referencedRelation: "channels"
      referencedColumns: ["id","project_id"]
    },{
      foreignKeyName: "channel_slots_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"channel_snapshots": {
                  Row: {
                    "captured_on": string,"channel_id": string,"project_id": string,"subscribers": number
                  }
                  ComputedFields: never
                  Insert: {
                    "captured_on": string,"channel_id": string,"project_id": string,"subscribers": number
                  }
                  Update: {
                    "captured_on"?: string,"channel_id"?: string,"project_id"?: string,"subscribers"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "channel_snapshots_channel_same_project_fkey"
      columns: ["channel_id","project_id"]
isOneToOne: false
      referencedRelation: "channels"
      referencedColumns: ["id","project_id"]
    },{
      foreignKeyName: "channel_snapshots_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"channels": {
                  Row: {
                    "created_at": string,"external_id": string | null,"handle": string | null,"id": string,"instructions": string | null,"language": Database["public"]['Enums']["content_language"],"name": string,"platform": Database["public"]['Enums']["platform"],"project_id": string,"role": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"external_id"?: string | null,"handle"?: string | null,"id"?: string,"instructions"?: string | null,"language"?: Database["public"]['Enums']["content_language"],"name": string,"platform": Database["public"]['Enums']["platform"],"project_id": string,"role"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"external_id"?: string | null,"handle"?: string | null,"id"?: string,"instructions"?: string | null,"language"?: Database["public"]['Enums']["content_language"],"name"?: string,"platform"?: Database["public"]['Enums']["platform"],"project_id"?: string,"role"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "channels_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"content_items": {
                  Row: {
                    "angle": string | null,"applied_fixes": NonNullable<Json>,"assignee_id": string | null,"body": string | null,"campaign_id": string | null,"channel_id": string | null,"check_design": boolean,"check_media": boolean,"check_text": boolean,"created_at": string,"created_by": string | null,"external_post_id": string | null,"framework": string | null,"headline_type": string | null,"id": string,"is_suggestion": boolean,"language": Database["public"]['Enums']["content_language"],"learned_at": string | null,"parent_id": string | null,"planned_for": string | null,"platform_fields": NonNullable<Json>,"project_id": string,"publish_error": string | null,"published_at": string | null,"published_body": string | null,"published_buttons": Json | null,"published_url": string | null,"raw_input": string | null,"recurrence_id": string | null,"rubric_id": string | null,"scheduled_at": string | null,"source": Database["public"]['Enums']["idea_source"],"status": Database["public"]['Enums']["item_status"],"title": string,"updated_at": string,"webhook_post_json": Json | null
                  }
                  ComputedFields: "webhook_post_json"
                  Insert: {
                    "angle"?: string | null,"applied_fixes"?: NonNullable<Json>,"assignee_id"?: string | null,"body"?: string | null,"campaign_id"?: string | null,"channel_id"?: string | null,"check_design"?: boolean,"check_media"?: boolean,"check_text"?: boolean,"created_at"?: string,"created_by"?: string | null,"external_post_id"?: string | null,"framework"?: string | null,"headline_type"?: string | null,"id"?: string,"is_suggestion"?: boolean,"language"?: Database["public"]['Enums']["content_language"],"learned_at"?: string | null,"parent_id"?: string | null,"planned_for"?: string | null,"platform_fields"?: NonNullable<Json>,"project_id": string,"publish_error"?: string | null,"published_at"?: string | null,"published_body"?: string | null,"published_buttons"?: Json | null,"published_url"?: string | null,"raw_input"?: string | null,"recurrence_id"?: string | null,"rubric_id"?: string | null,"scheduled_at"?: string | null,"source"?: Database["public"]['Enums']["idea_source"],"status"?: Database["public"]['Enums']["item_status"],"title": string,"updated_at"?: string
                  }
                  Update: {
                    "angle"?: string | null,"applied_fixes"?: NonNullable<Json>,"assignee_id"?: string | null,"body"?: string | null,"campaign_id"?: string | null,"channel_id"?: string | null,"check_design"?: boolean,"check_media"?: boolean,"check_text"?: boolean,"created_at"?: string,"created_by"?: string | null,"external_post_id"?: string | null,"framework"?: string | null,"headline_type"?: string | null,"id"?: string,"is_suggestion"?: boolean,"language"?: Database["public"]['Enums']["content_language"],"learned_at"?: string | null,"parent_id"?: string | null,"planned_for"?: string | null,"platform_fields"?: NonNullable<Json>,"project_id"?: string,"publish_error"?: string | null,"published_at"?: string | null,"published_body"?: string | null,"published_buttons"?: Json | null,"published_url"?: string | null,"raw_input"?: string | null,"recurrence_id"?: string | null,"rubric_id"?: string | null,"scheduled_at"?: string | null,"source"?: Database["public"]['Enums']["idea_source"],"status"?: Database["public"]['Enums']["item_status"],"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "content_items_assignee_id_fkey"
      columns: ["assignee_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "content_items_campaign_same_project_fkey"
      columns: ["campaign_id","project_id"]
isOneToOne: false
      referencedRelation: "campaigns"
      referencedColumns: ["id","project_id"]
    },{
      foreignKeyName: "content_items_channel_same_project_fkey"
      columns: ["channel_id","project_id"]
isOneToOne: false
      referencedRelation: "channels"
      referencedColumns: ["id","project_id"]
    },{
      foreignKeyName: "content_items_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "content_items_parent_same_project_fkey"
      columns: ["parent_id","project_id"]
isOneToOne: false
      referencedRelation: "content_items"
      referencedColumns: ["id","project_id"]
    },{
      foreignKeyName: "content_items_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "content_items_recurrence_same_project_fkey"
      columns: ["recurrence_id","project_id"]
isOneToOne: false
      referencedRelation: "recurrences"
      referencedColumns: ["id","project_id"]
    },{
      foreignKeyName: "content_items_rubric_same_project_fkey"
      columns: ["rubric_id","project_id"]
isOneToOne: false
      referencedRelation: "rubrics"
      referencedColumns: ["id","project_id"]
    }
                  ]
                },"draft_options": {
                  Row: {
                    "agent_name": string | null,"body": string,"chosen": boolean,"created_at": string,"id": string,"item_id": string,"label": Database["public"]['Enums']["option_label"]
                  }
                  ComputedFields: never
                  Insert: {
                    "agent_name"?: string | null,"body": string,"chosen"?: boolean,"created_at"?: string,"id"?: string,"item_id": string,"label": Database["public"]['Enums']["option_label"]
                  }
                  Update: {
                    "agent_name"?: string | null,"body"?: string,"chosen"?: boolean,"created_at"?: string,"id"?: string,"item_id"?: string,"label"?: Database["public"]['Enums']["option_label"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "draft_options_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "content_items"
      referencedColumns: ["id"]
    }
                  ]
                },"history_imports": {
                  Row: {
                    "account": string,"channel_id": string | null,"finished_at": string | null,"id": string,"message": string | null,"oldest_at": string | null,"platform": string,"posts_found": number,"project_id": string,"run_id": string,"started_at": string,"stats": Json | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "account": string,"channel_id"?: string | null,"finished_at"?: string | null,"id"?: string,"message"?: string | null,"oldest_at"?: string | null,"platform": string,"posts_found"?: number,"project_id": string,"run_id": string,"started_at"?: string,"stats"?: Json | null,"status"?: string
                  }
                  Update: {
                    "account"?: string,"channel_id"?: string | null,"finished_at"?: string | null,"id"?: string,"message"?: string | null,"oldest_at"?: string | null,"platform"?: string,"posts_found"?: number,"project_id"?: string,"run_id"?: string,"started_at"?: string,"stats"?: Json | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "history_imports_channel_same_project_fkey"
      columns: ["channel_id","project_id"]
isOneToOne: false
      referencedRelation: "channels"
      referencedColumns: ["id","project_id"]
    },{
      foreignKeyName: "history_imports_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "history_imports_run_id_fkey"
      columns: ["run_id"]
isOneToOne: false
      referencedRelation: "history_runs"
      referencedColumns: ["id"]
    }
                  ]
                },"history_runs": {
                  Row: {
                    "created_at": string,"created_by": string | null,"finished_at": string | null,"id": string,"insights": Json | null,"message": string | null,"project_id": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"finished_at"?: string | null,"id"?: string,"insights"?: Json | null,"message"?: string | null,"project_id": string,"status"?: string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"finished_at"?: string | null,"id"?: string,"insights"?: Json | null,"message"?: string | null,"project_id"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "history_runs_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "history_runs_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"imported_posts": {
                  Row: {
                    "channel_id": string | null,"external_id": string,"forwards": number | null,"id": string,"imported_at": string,"media": (string)[],"platform": string,"posted_at": string | null,"project_id": string,"reactions": number | null,"source": string,"text": string,"url": string | null,"views": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "channel_id"?: string | null,"external_id": string,"forwards"?: number | null,"id"?: string,"imported_at"?: string,"media"?: (string)[],"platform": string,"posted_at"?: string | null,"project_id": string,"reactions"?: number | null,"source": string,"text"?: string,"url"?: string | null,"views"?: number | null
                  }
                  Update: {
                    "channel_id"?: string | null,"external_id"?: string,"forwards"?: number | null,"id"?: string,"imported_at"?: string,"media"?: (string)[],"platform"?: string,"posted_at"?: string | null,"project_id"?: string,"reactions"?: number | null,"source"?: string,"text"?: string,"url"?: string | null,"views"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "imported_posts_channel_same_project_fkey"
      columns: ["channel_id","project_id"]
isOneToOne: false
      referencedRelation: "channels"
      referencedColumns: ["id","project_id"]
    },{
      foreignKeyName: "imported_posts_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"item_comments": {
                  Row: {
                    "author_id": string | null,"body": string,"created_at": string,"guest_name": string | null,"id": string,"item_id": string,"kind": Database["public"]['Enums']["comment_kind"],"mentions": (string)[],"project_id": string,"review_link_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string | null,"body": string,"created_at"?: string,"guest_name"?: string | null,"id"?: string,"item_id": string,"kind"?: Database["public"]['Enums']["comment_kind"],"mentions"?: (string)[],"project_id": string,"review_link_id"?: string | null
                  }
                  Update: {
                    "author_id"?: string | null,"body"?: string,"created_at"?: string,"guest_name"?: string | null,"id"?: string,"item_id"?: string,"kind"?: Database["public"]['Enums']["comment_kind"],"mentions"?: (string)[],"project_id"?: string,"review_link_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "item_comments_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "item_comments_item_same_project_fkey"
      columns: ["item_id","project_id"]
isOneToOne: false
      referencedRelation: "content_items"
      referencedColumns: ["id","project_id"]
    },{
      foreignKeyName: "item_comments_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "item_comments_review_link_id_fkey"
      columns: ["review_link_id"]
isOneToOne: false
      referencedRelation: "review_links"
      referencedColumns: ["id"]
    }
                  ]
                },"item_events": {
                  Row: {
                    "actor_id": string | null,"comment_id": string | null,"created_at": string,"from_status": Database["public"]['Enums']["item_status"] | null,"guest_name": string | null,"id": number,"item_id": string,"kind": Database["public"]['Enums']["item_event_kind"],"project_id": string,"review_link_id": string | null,"to_status": Database["public"]['Enums']["item_status"] | null
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id"?: string | null,"comment_id"?: string | null,"created_at"?: string,"from_status"?: Database["public"]['Enums']["item_status"] | null,"guest_name"?: string | null,"id"?: never,"item_id": string,"kind": Database["public"]['Enums']["item_event_kind"],"project_id": string,"review_link_id"?: string | null,"to_status"?: Database["public"]['Enums']["item_status"] | null
                  }
                  Update: {
                    "actor_id"?: string | null,"comment_id"?: string | null,"created_at"?: string,"from_status"?: Database["public"]['Enums']["item_status"] | null,"guest_name"?: string | null,"id"?: never,"item_id"?: string,"kind"?: Database["public"]['Enums']["item_event_kind"],"project_id"?: string,"review_link_id"?: string | null,"to_status"?: Database["public"]['Enums']["item_status"] | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "item_events_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "item_events_comment_id_fkey"
      columns: ["comment_id"]
isOneToOne: false
      referencedRelation: "item_comments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "item_events_item_same_project_fkey"
      columns: ["item_id","project_id"]
isOneToOne: false
      referencedRelation: "content_items"
      referencedColumns: ["id","project_id"]
    },{
      foreignKeyName: "item_events_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "item_events_review_link_id_fkey"
      columns: ["review_link_id"]
isOneToOne: false
      referencedRelation: "review_links"
      referencedColumns: ["id"]
    }
                  ]
                },"market_briefs": {
                  Row: {
                    "brief": NonNullable<Json>,"channel_stats": NonNullable<Json>,"created_at": string,"created_by": string | null,"id": string,"inputs": NonNullable<Json>,"project_id": string,"sources": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "brief": NonNullable<Json>,"channel_stats"?: NonNullable<Json>,"created_at"?: string,"created_by"?: string | null,"id"?: string,"inputs"?: NonNullable<Json>,"project_id": string,"sources"?: NonNullable<Json>
                  }
                  Update: {
                    "brief"?: NonNullable<Json>,"channel_stats"?: NonNullable<Json>,"created_at"?: string,"created_by"?: string | null,"id"?: string,"inputs"?: NonNullable<Json>,"project_id"?: string,"sources"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "market_briefs_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "market_briefs_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"market_signals": {
                  Row: {
                    "created_at": string,"id": string,"items": NonNullable<Json>,"project_id": string,"sources": NonNullable<Json>,"week": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"items": NonNullable<Json>,"project_id": string,"sources"?: NonNullable<Json>,"week": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"items"?: NonNullable<Json>,"project_id"?: string,"sources"?: NonNullable<Json>,"week"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "market_signals_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "attempts": number,"claimed_at": string | null,"created_at": string,"error": string | null,"id": number,"item_id": string | null,"kind": Database["public"]['Enums']["notification_kind"],"payload": NonNullable<Json>,"project_id": string,"read_at": string | null,"sent_at": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attempts"?: number,"claimed_at"?: string | null,"created_at"?: string,"error"?: string | null,"id"?: never,"item_id"?: string | null,"kind": Database["public"]['Enums']["notification_kind"],"payload"?: NonNullable<Json>,"project_id": string,"read_at"?: string | null,"sent_at"?: string | null,"user_id": string
                  }
                  Update: {
                    "attempts"?: number,"claimed_at"?: string | null,"created_at"?: string,"error"?: string | null,"id"?: never,"item_id"?: string | null,"kind"?: Database["public"]['Enums']["notification_kind"],"payload"?: NonNullable<Json>,"project_id"?: string,"read_at"?: string | null,"sent_at"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_item_same_project_fkey"
      columns: ["item_id","project_id"]
isOneToOne: false
      referencedRelation: "content_items"
      referencedColumns: ["id","project_id"]
    },{
      foreignKeyName: "notifications_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"plans": {
                  Row: {
                    "autopilot_every_days": number | null,"id": string,"max_brands": number,"monthly_credits": number,"sort": number
                  }
                  ComputedFields: never
                  Insert: {
                    "autopilot_every_days"?: number | null,"id": string,"max_brands": number,"monthly_credits": number,"sort": number
                  }
                  Update: {
                    "autopilot_every_days"?: number | null,"id"?: string,"max_brands"?: number,"monthly_credits"?: number,"sort"?: number
                  }
                  Relationships: [
                    
                  ]
                },"post_metrics": {
                  Row: {
                    "captured_at": string,"clicks": number | null,"comments": number | null,"created_by": string | null,"felt_right": boolean | null,"id": string,"item_id": string,"leads": number | null,"note": string | null,"project_id": string,"reactions": number | null,"shares": number | null,"source": Database["public"]['Enums']["metric_source"],"views": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "captured_at"?: string,"clicks"?: number | null,"comments"?: number | null,"created_by"?: string | null,"felt_right"?: boolean | null,"id"?: string,"item_id": string,"leads"?: number | null,"note"?: string | null,"project_id": string,"reactions"?: number | null,"shares"?: number | null,"source"?: Database["public"]['Enums']["metric_source"],"views"?: number | null
                  }
                  Update: {
                    "captured_at"?: string,"clicks"?: number | null,"comments"?: number | null,"created_by"?: string | null,"felt_right"?: boolean | null,"id"?: string,"item_id"?: string,"leads"?: number | null,"note"?: string | null,"project_id"?: string,"reactions"?: number | null,"shares"?: number | null,"source"?: Database["public"]['Enums']["metric_source"],"views"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "post_metrics_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "post_metrics_item_same_project_fkey"
      columns: ["item_id","project_id"]
isOneToOne: false
      referencedRelation: "content_items"
      referencedColumns: ["id","project_id"]
    },{
      foreignKeyName: "post_metrics_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "beta_until": string | null,"created_at": string,"full_name": string | null,"goal": string | null,"id": string,"onboarded_at": string | null,"plan": string,"referral_source": string | null,"role": string | null,"ui_language": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "beta_until"?: string | null,"created_at"?: string,"full_name"?: string | null,"goal"?: string | null,"id": string,"onboarded_at"?: string | null,"plan"?: string,"referral_source"?: string | null,"role"?: string | null,"ui_language"?: string | null
                  }
                  Update: {
                    "beta_until"?: string | null,"created_at"?: string,"full_name"?: string | null,"goal"?: string | null,"id"?: string,"onboarded_at"?: string | null,"plan"?: string,"referral_source"?: string | null,"role"?: string | null,"ui_language"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "profiles_plan_fkey"
      columns: ["plan"]
isOneToOne: false
      referencedRelation: "plans"
      referencedColumns: ["id"]
    }
                  ]
                },"project_invites": {
                  Row: {
                    "created_at": string,"created_by": string | null,"expires_at": string,"id": string,"project_id": string,"revoked_at": string | null,"role": Database["public"]['Enums']["member_role"],"token_hash": string,"used_at": string | null,"used_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"expires_at": string,"id"?: string,"project_id": string,"revoked_at"?: string | null,"role": Database["public"]['Enums']["member_role"],"token_hash": string,"used_at"?: string | null,"used_by"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"expires_at"?: string,"id"?: string,"project_id"?: string,"revoked_at"?: string | null,"role"?: Database["public"]['Enums']["member_role"],"token_hash"?: string,"used_at"?: string | null,"used_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "project_invites_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "project_invites_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "project_invites_used_by_fkey"
      columns: ["used_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"project_members": {
                  Row: {
                    "created_at": string,"project_id": string,"role": Database["public"]['Enums']["member_role"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"project_id": string,"role"?: Database["public"]['Enums']["member_role"],"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"project_id"?: string,"role"?: Database["public"]['Enums']["member_role"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "project_members_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "project_members_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"projects": {
                  Row: {
                    "created_at": string,"id": string,"industry": string | null,"month_planned_at": string | null,"name": string,"owner_id": string,"type": Database["public"]['Enums']["project_type"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"industry"?: string | null,"month_planned_at"?: string | null,"name": string,"owner_id": string,"type"?: Database["public"]['Enums']["project_type"],"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"industry"?: string | null,"month_planned_at"?: string | null,"name"?: string,"owner_id"?: string,"type"?: Database["public"]['Enums']["project_type"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "projects_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"recurrences": {
                  Row: {
                    "created_at": string,"created_by": string | null,"every": Database["public"]['Enums']["repeat_every"],"id": string,"project_id": string,"starts_on": string,"weekdays": (number)[] | null,"weeks": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"every"?: Database["public"]['Enums']["repeat_every"],"id"?: string,"project_id": string,"starts_on": string,"weekdays"?: (number)[] | null,"weeks": number
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"every"?: Database["public"]['Enums']["repeat_every"],"id"?: string,"project_id"?: string,"starts_on"?: string,"weekdays"?: (number)[] | null,"weeks"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "recurrences_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "recurrences_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"review_links": {
                  Row: {
                    "created_at": string,"created_by": string | null,"expires_at": string,"id": string,"item_id": string | null,"last_used_at": string | null,"period_end": string | null,"period_start": string | null,"project_id": string,"revoked_at": string | null,"token_hash": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"expires_at": string,"id"?: string,"item_id"?: string | null,"last_used_at"?: string | null,"period_end"?: string | null,"period_start"?: string | null,"project_id": string,"revoked_at"?: string | null,"token_hash": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"expires_at"?: string,"id"?: string,"item_id"?: string | null,"last_used_at"?: string | null,"period_end"?: string | null,"period_start"?: string | null,"project_id"?: string,"revoked_at"?: string | null,"token_hash"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "review_links_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "review_links_item_same_project_fkey"
      columns: ["item_id","project_id"]
isOneToOne: false
      referencedRelation: "content_items"
      referencedColumns: ["id","project_id"]
    },{
      foreignKeyName: "review_links_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"rubrics": {
                  Row: {
                    "active": boolean,"channel_id": string | null,"color": Database["public"]['Enums']["rubric_color"],"created_at": string,"default_framework": string | null,"description": string | null,"format": Database["public"]['Enums']["content_format"],"goal": Database["public"]['Enums']["content_goal"],"id": string,"name": string,"per_month": number,"project_id": string,"reference_urls": (string)[]
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"channel_id"?: string | null,"color"?: Database["public"]['Enums']["rubric_color"],"created_at"?: string,"default_framework"?: string | null,"description"?: string | null,"format": Database["public"]['Enums']["content_format"],"goal": Database["public"]['Enums']["content_goal"],"id"?: string,"name": string,"per_month"?: number,"project_id": string,"reference_urls"?: (string)[]
                  }
                  Update: {
                    "active"?: boolean,"channel_id"?: string | null,"color"?: Database["public"]['Enums']["rubric_color"],"created_at"?: string,"default_framework"?: string | null,"description"?: string | null,"format"?: Database["public"]['Enums']["content_format"],"goal"?: Database["public"]['Enums']["content_goal"],"id"?: string,"name"?: string,"per_month"?: number,"project_id"?: string,"reference_urls"?: (string)[]
                  }
                  Relationships: [
                    {
      foreignKeyName: "rubrics_channel_same_project_fkey"
      columns: ["channel_id","project_id"]
isOneToOne: false
      referencedRelation: "channels"
      referencedColumns: ["id","project_id"]
    },{
      foreignKeyName: "rubrics_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"telegram_link_codes": {
                  Row: {
                    "code_hash": string,"created_at": string,"expires_at": string,"used_at": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code_hash": string,"created_at"?: string,"expires_at"?: string,"used_at"?: string | null,"user_id": string
                  }
                  Update: {
                    "code_hash"?: string,"created_at"?: string,"expires_at"?: string,"used_at"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "telegram_link_codes_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"telegram_links": {
                  Row: {
                    "enabled": boolean,"linked_at": string,"notify_reminders": boolean,"tg_user_id": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "enabled"?: boolean,"linked_at"?: string,"notify_reminders"?: boolean,"tg_user_id": number,"user_id": string
                  }
                  Update: {
                    "enabled"?: boolean,"linked_at"?: string,"notify_reminders"?: boolean,"tg_user_id"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "telegram_links_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"webhook_deliveries": {
                  Row: {
                    "attempts": number,"created_at": string,"data": NonNullable<Json>,"dedupe_key": string | null,"delivered_at": string | null,"event": Database["public"]['Enums']["webhook_event"],"event_id": string,"id": number,"last_error": string | null,"last_status_code": number | null,"next_attempt_at": string,"project_id": string,"status": Database["public"]['Enums']["webhook_delivery_status"],"webhook_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attempts"?: number,"created_at"?: string,"data": NonNullable<Json>,"dedupe_key"?: string | null,"delivered_at"?: string | null,"event": Database["public"]['Enums']["webhook_event"],"event_id"?: string,"id"?: never,"last_error"?: string | null,"last_status_code"?: number | null,"next_attempt_at"?: string,"project_id": string,"status"?: Database["public"]['Enums']["webhook_delivery_status"],"webhook_id": string
                  }
                  Update: {
                    "attempts"?: number,"created_at"?: string,"data"?: NonNullable<Json>,"dedupe_key"?: string | null,"delivered_at"?: string | null,"event"?: Database["public"]['Enums']["webhook_event"],"event_id"?: string,"id"?: never,"last_error"?: string | null,"last_status_code"?: number | null,"next_attempt_at"?: string,"project_id"?: string,"status"?: Database["public"]['Enums']["webhook_delivery_status"],"webhook_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "webhook_deliveries_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "webhook_deliveries_webhook_id_fkey"
      columns: ["webhook_id"]
isOneToOne: false
      referencedRelation: "webhooks"
      referencedColumns: ["id"]
    }
                  ]
                },"webhooks": {
                  Row: {
                    "active": boolean,"created_at": string,"created_by": string | null,"events": (Database["public"]['Enums']["webhook_event"])[],"id": string,"project_id": string,"secret": string,"url": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"created_by"?: string | null,"events": (Database["public"]['Enums']["webhook_event"])[],"id"?: string,"project_id": string,"secret": string,"url": string
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"created_by"?: string | null,"events"?: (Database["public"]['Enums']["webhook_event"])[],"id"?: string,"project_id"?: string,"secret"?: string,"url"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "webhooks_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "webhooks_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "accept_invite":
{ Args: { "p_token": string }; Returns: string
                           },
"admin_traction":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"agent_propose_rule":
{ Args: { "p_evidence": string,"p_item_id"?: string,"p_key_id": string,"p_kind": Database["public"]['Enums']["rule_kind"],"p_project_id": string,"p_text": string }; Returns: Json
                           },
"agent_submit_draft":
{ Args: { "p_agent_name"?: string,"p_body": string,"p_item_id": string,"p_key_id": string }; Returns: Json
                           },
"api_key_authenticate":
{ Args: { "p_key": string,"p_per_minute": number }; Returns: {
              "key_id": string,"project_ids": (string)[],"rate_limited": boolean,"scope": Database["public"]['Enums']["api_key_scope"],"user_id": string
            }[]
                           },
"api_key_brands":
{ Args: { "p_key_id": string }; Returns: {
              "can_write": boolean,"name": string,"project_id": string,"role": Database["public"]['Enums']["member_role"]
            }[]
                           },
"can_edit_project":
{ Args: { "p_project_id": string }; Returns: boolean
                           },
"charge_autopilot_run":
{ Args: { "p_charge": boolean,"p_project_id": string }; Returns: number
                           },
"claim_webhook_deliveries":
{ Args: { "p_limit": number }; Returns: {
              "attempts": number,"brand_name": string,"created_at": string,"data": Json,"event": Database["public"]['Enums']["webhook_event"],"event_id": string,"id": number,"project_id": string,"secret": string,"url": string,"webhook_id": string
            }[]
                           },
"collab_token":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"collab_token_hash":
{ Args: { "p_token": string }; Returns: string
                           },
"create_api_key":
{ Args: { "p_name": string,"p_project_ids"?: (string)[],"p_scope": Database["public"]['Enums']["api_key_scope"] }; Returns: Json
                           },
"create_project_invite":
{ Args: { "p_days": number,"p_project_id": string,"p_role": Database["public"]['Enums']["member_role"] }; Returns: string
                           },
"create_review_link":
{ Args: { "p_days": number,"p_item_id": string,"p_period_end": string,"p_period_start": string,"p_project_id": string }; Returns: string
                           },
"create_webhook":
{ Args: { "p_events": (Database["public"]['Enums']["webhook_event"])[],"p_project_id": string,"p_url": string }; Returns: Json
                           },
"credit_weight":
{ Args: { "p_action": string }; Returns: number
                           },
"credits_used":
{ Args: { "p_user_id": string }; Returns: number
                           },
"enqueue_autopilot_notifications":
{ Args: { "p_project_id": string,"p_ready": number,"p_week": string }; Returns: number
                           },
"enqueue_review_digests":
{ Args: { "p_day": string }; Returns: number
                           },
"enqueue_webhook_event":
{ Args: { "p_data": Json,"p_dedupe"?: string,"p_event": Database["public"]['Enums']["webhook_event"],"p_project_id": string }; Returns: number
                           },
"invite_preview":
{ Args: { "p_token": string }; Returns: {
              "already_member": boolean,"project_id": string,"project_name": string,"role": Database["public"]['Enums']["member_role"]
            }[]
                           },
"is_project_member":
{ Args: { "p_project_id": string }; Returns: boolean
                           },
"is_project_owner":
{ Args: { "p_project_id": string }; Returns: boolean
                           },
"log_item_event":
{ Args: { "p_comment_id": string,"p_from": Database["public"]['Enums']["item_status"],"p_item_id": string,"p_kind": Database["public"]['Enums']["item_event_kind"],"p_project_id": string,"p_to": Database["public"]['Enums']["item_status"] }; Returns: undefined
                           },
"mark_notifications_read":
{ Args: { "p_ids"?: (number)[] }; Returns: number
                           },
"month_start":
{ Args: { "p_at"?: string }; Returns: string
                           },
"my_plan":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"notification_actor":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"project_autopilot_every_days":
{ Args: { "p_project_id": string }; Returns: number
                           },
"request_autopilot_run":
{ Args: { "p_project_id": string }; Returns: string
                           },
"reserve_ai_usage":
{ Args: { "p_action": string,"p_daily_limit": number,"p_model": string,"p_project_id": string,"p_user_id": string }; Returns: number
                           },
"reserve_autopilot_usage":
{ Args: { "p_action": string,"p_global_daily_limit": number,"p_model": string,"p_project_id": string,"p_weekly_limit": number }; Returns: number
                           },
"review_decide":
{ Args: { "p_comment": string,"p_decision": string,"p_guest_name": string,"p_item_id": string,"p_token": string }; Returns: string
                           },
"review_link_by_token":
{ Args: { "p_token": string }; Returns: {
              "created_at": string,
"created_by": string | null,
"expires_at": string,
"id": string,
"item_id": string | null,
"last_used_at": string | null,
"period_end": string | null,
"period_start": string | null,
"project_id": string,
"revoked_at": string | null,
"token_hash": string
            }
                          SetofOptions: {
        from: "*"
        to: "review_links"
        isOneToOne: true
        isSetofReturn: false
      } },
"review_page":
{ Args: { "p_token": string }; Returns: Json
                           },
"review_scope_items":
{ Args: { "p_link_id": string }; Returns: {
              "body": string,"channel_name": string,"id": string,"planned_for": string,"platform": Database["public"]['Enums']["platform"],"scheduled_at": string,"status": Database["public"]['Enums']["item_status"],"title": string
            }[]
                           },
"revoke_api_key":
{ Args: { "p_id": string }; Returns: boolean
                           },
"rule_text_key":
{ Args: { "p_text": string }; Returns: string
                           },
"set_channel_slots":
{ Args: { "p_channel_id": string,"p_project_id": string,"p_slots": Json }; Returns: undefined
                           },
"signup_count":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"telegram_approve_item":
{ Args: { "p_item_id": string,"p_user_id": string }; Returns: string
                           },
"telegram_redeem_link_code":
{ Args: { "p_code_hash": string,"p_tg_user_id": number }; Returns: string
                           },
"trigger_autopilot_cron":
{ Args: { "p_project_id"?: string }; Returns: undefined
                           },
"trigger_notify_cron":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"trigger_publish_cron":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"trigger_webhooks_cron":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"webhook_post_json":
{ Args: { "p": Omit<Database["public"]['Tables']["content_items"]['Row'], Database["public"]['Tables']["content_items"]['ComputedFields']> }; Returns: Json
                           }
          }
          Enums: {
            "api_key_scope": "read"|"write","asset_kind": "snippet"|"glossary"|"reference_post"|"logo"|"colour"|"font"|"photo"|"template"|"document","campaign_status": "planned"|"done"|"cancelled","campaign_type": "event"|"launch"|"other","comment_kind": "comment"|"changes_requested","content_format": "post"|"carousel"|"reels"|"stories"|"video"|"shorts"|"article"|"poll"|"poster"|"photo_dump"|"live"|"forward","content_goal": "awareness"|"reach"|"engagement"|"trust"|"value"|"traffic"|"sales"|"community_growth","content_language": "en"|"uz"|"uz_cyrl"|"ru","idea_source": "team"|"audience_request"|"event_feedback"|"comments"|"trend"|"other_brand"|"analytics"|"ai_plan"|"campaign"|"capture_bot"|"mcp","item_event_kind": "status_changed"|"commented"|"changes_requested","item_status": "idea"|"drafting"|"in_review"|"approved"|"scheduled"|"published"|"archived","member_role": "owner"|"editor"|"reviewer","metric_source": "manual"|"telegram_preview","notification_kind": "review_requested"|"approved"|"published"|"publish_failed"|"review_digest"|"autopilot_ready","onboarding_path": "import"|"scratch","option_label": "typical"|"bold"|"rare"|"agent","platform": "telegram"|"linkedin"|"instagram"|"youtube"|"x","project_type": "personal"|"startup"|"business"|"community"|"other","repeat_every": "day"|"week"|"two_weeks"|"thirty_days","rubric_color": "butter"|"rose"|"sky"|"lilac"|"peach"|"mint","rule_kind": "never"|"always"|"style","rule_source": "onboarding"|"edit"|"manual"|"results"|"history"|"agent","rule_status": "proposed"|"active"|"dismissed","webhook_delivery_status": "pending"|"delivered"|"failed","webhook_event": "post.published"|"post.failed"|"review.approved"|"review.changes_requested"|"autopilot.ready"|"ping"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "api_key_scope": ["read", "write"],"asset_kind": ["snippet", "glossary", "reference_post", "logo", "colour", "font", "photo", "template", "document"],"campaign_status": ["planned", "done", "cancelled"],"campaign_type": ["event", "launch", "other"],"comment_kind": ["comment", "changes_requested"],"content_format": ["post", "carousel", "reels", "stories", "video", "shorts", "article", "poll", "poster", "photo_dump", "live", "forward"],"content_goal": ["awareness", "reach", "engagement", "trust", "value", "traffic", "sales", "community_growth"],"content_language": ["en", "uz", "uz_cyrl", "ru"],"idea_source": ["team", "audience_request", "event_feedback", "comments", "trend", "other_brand", "analytics", "ai_plan", "campaign", "capture_bot", "mcp"],"item_event_kind": ["status_changed", "commented", "changes_requested"],"item_status": ["idea", "drafting", "in_review", "approved", "scheduled", "published", "archived"],"member_role": ["owner", "editor", "reviewer"],"metric_source": ["manual", "telegram_preview"],"notification_kind": ["review_requested", "approved", "published", "publish_failed", "review_digest", "autopilot_ready"],"onboarding_path": ["import", "scratch"],"option_label": ["typical", "bold", "rare", "agent"],"platform": ["telegram", "linkedin", "instagram", "youtube", "x"],"project_type": ["personal", "startup", "business", "community", "other"],"repeat_every": ["day", "week", "two_weeks", "thirty_days"],"rubric_color": ["butter", "rose", "sky", "lilac", "peach", "mint"],"rule_kind": ["never", "always", "style"],"rule_source": ["onboarding", "edit", "manual", "results", "history", "agent"],"rule_status": ["proposed", "active", "dismissed"],"webhook_delivery_status": ["pending", "delivered", "failed"],"webhook_event": ["post.published", "post.failed", "review.approved", "review.changes_requested", "autopilot.ready", "ping"]
          }
        }
} as const
