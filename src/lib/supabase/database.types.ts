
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
            "ai_usage": {
                  Row: {
                    "action": string,"created_at": string,"id": number,"input_tokens": number,"model": string,"output_tokens": number,"project_id": string | null,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"created_at"?: string,"id"?: never,"input_tokens"?: number,"model": string,"output_tokens"?: number,"project_id"?: string | null,"user_id"?: string | null
                  }
                  Update: {
                    "action"?: string,"created_at"?: string,"id"?: never,"input_tokens"?: number,"model"?: string,"output_tokens"?: number,"project_id"?: string | null,"user_id"?: string | null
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
                },"assets": {
                  Row: {
                    "channel_id": string | null,"created_at": string,"created_by": string | null,"id": string,"kind": Database["public"]['Enums']["asset_kind"],"mime_type": string | null,"name": string,"project_id": string,"size_bytes": number | null,"storage_path": string | null,"text_value": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "channel_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"id"?: string,"kind": Database["public"]['Enums']["asset_kind"],"mime_type"?: string | null,"name": string,"project_id": string,"size_bytes"?: number | null,"storage_path"?: string | null,"text_value"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "channel_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"id"?: string,"kind"?: Database["public"]['Enums']["asset_kind"],"mime_type"?: string | null,"name"?: string,"project_id"?: string,"size_bytes"?: number | null,"storage_path"?: string | null,"text_value"?: string | null,"updated_at"?: string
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
                    "assignee_id": string | null,"body": string | null,"campaign_id": string | null,"channel_id": string | null,"check_design": boolean,"check_media": boolean,"check_text": boolean,"created_at": string,"created_by": string | null,"external_post_id": string | null,"framework": string | null,"headline_type": string | null,"id": string,"is_suggestion": boolean,"language": Database["public"]['Enums']["content_language"],"parent_id": string | null,"planned_for": string | null,"platform_fields": NonNullable<Json>,"project_id": string,"publish_error": string | null,"published_at": string | null,"raw_input": string | null,"rubric_id": string | null,"scheduled_at": string | null,"source": Database["public"]['Enums']["idea_source"],"status": Database["public"]['Enums']["item_status"],"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assignee_id"?: string | null,"body"?: string | null,"campaign_id"?: string | null,"channel_id"?: string | null,"check_design"?: boolean,"check_media"?: boolean,"check_text"?: boolean,"created_at"?: string,"created_by"?: string | null,"external_post_id"?: string | null,"framework"?: string | null,"headline_type"?: string | null,"id"?: string,"is_suggestion"?: boolean,"language"?: Database["public"]['Enums']["content_language"],"parent_id"?: string | null,"planned_for"?: string | null,"platform_fields"?: NonNullable<Json>,"project_id": string,"publish_error"?: string | null,"published_at"?: string | null,"raw_input"?: string | null,"rubric_id"?: string | null,"scheduled_at"?: string | null,"source"?: Database["public"]['Enums']["idea_source"],"status"?: Database["public"]['Enums']["item_status"],"title": string,"updated_at"?: string
                  }
                  Update: {
                    "assignee_id"?: string | null,"body"?: string | null,"campaign_id"?: string | null,"channel_id"?: string | null,"check_design"?: boolean,"check_media"?: boolean,"check_text"?: boolean,"created_at"?: string,"created_by"?: string | null,"external_post_id"?: string | null,"framework"?: string | null,"headline_type"?: string | null,"id"?: string,"is_suggestion"?: boolean,"language"?: Database["public"]['Enums']["content_language"],"parent_id"?: string | null,"planned_for"?: string | null,"platform_fields"?: NonNullable<Json>,"project_id"?: string,"publish_error"?: string | null,"published_at"?: string | null,"raw_input"?: string | null,"rubric_id"?: string | null,"scheduled_at"?: string | null,"source"?: Database["public"]['Enums']["idea_source"],"status"?: Database["public"]['Enums']["item_status"],"title"?: string,"updated_at"?: string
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
      foreignKeyName: "content_items_rubric_same_project_fkey"
      columns: ["rubric_id","project_id"]
isOneToOne: false
      referencedRelation: "rubrics"
      referencedColumns: ["id","project_id"]
    }
                  ]
                },"draft_options": {
                  Row: {
                    "body": string,"chosen": boolean,"created_at": string,"id": string,"item_id": string,"label": Database["public"]['Enums']["option_label"]
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"chosen"?: boolean,"created_at"?: string,"id"?: string,"item_id": string,"label": Database["public"]['Enums']["option_label"]
                  }
                  Update: {
                    "body"?: string,"chosen"?: boolean,"created_at"?: string,"id"?: string,"item_id"?: string,"label"?: Database["public"]['Enums']["option_label"]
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
                    "created_at": string,"full_name": string | null,"id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"full_name"?: string | null,"id": string
                  }
                  Update: {
                    "created_at"?: string,"full_name"?: string | null,"id"?: string
                  }
                  Relationships: [
                    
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
                    "created_at": string,"id": string,"name": string,"owner_id": string,"type": Database["public"]['Enums']["project_type"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string,"owner_id": string,"type"?: Database["public"]['Enums']["project_type"],"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string,"owner_id"?: string,"type"?: Database["public"]['Enums']["project_type"],"updated_at"?: string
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
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "can_edit_project":
{ Args: { "p_project_id": string }; Returns: boolean
                           },
"is_project_member":
{ Args: { "p_project_id": string }; Returns: boolean
                           },
"is_project_owner":
{ Args: { "p_project_id": string }; Returns: boolean
                           },
"reserve_ai_usage":
{ Args: { "p_action": string,"p_daily_limit": number,"p_model": string,"p_project_id": string,"p_user_id": string }; Returns: number
                           },
"signup_count":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"trigger_publish_cron":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           }
          }
          Enums: {
            "asset_kind": "snippet"|"glossary"|"reference_post"|"logo"|"colour"|"font"|"photo"|"template"|"document","campaign_status": "planned"|"done"|"cancelled","campaign_type": "event"|"launch"|"other","content_format": "post"|"carousel"|"reels"|"stories"|"video"|"shorts"|"article"|"poll"|"poster"|"photo_dump"|"live"|"forward","content_goal": "awareness"|"reach"|"engagement"|"trust"|"value"|"traffic"|"sales"|"community_growth","content_language": "en"|"uz"|"uz_cyrl"|"ru","idea_source": "team"|"audience_request"|"event_feedback"|"comments"|"trend"|"other_brand"|"analytics"|"ai_plan"|"campaign"|"capture_bot"|"mcp","item_status": "idea"|"drafting"|"in_review"|"approved"|"scheduled"|"published"|"archived","member_role": "owner"|"editor"|"reviewer","metric_source": "manual","onboarding_path": "import"|"scratch","option_label": "typical"|"bold"|"rare","platform": "telegram"|"linkedin"|"instagram"|"youtube"|"x","project_type": "personal"|"startup"|"community"|"other","rubric_color": "butter"|"rose"|"sky"|"lilac"|"peach"|"mint","rule_kind": "never"|"always"|"style","rule_source": "onboarding"|"edit"|"manual"|"results","rule_status": "proposed"|"active"|"dismissed"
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
            "asset_kind": ["snippet", "glossary", "reference_post", "logo", "colour", "font", "photo", "template", "document"],"campaign_status": ["planned", "done", "cancelled"],"campaign_type": ["event", "launch", "other"],"content_format": ["post", "carousel", "reels", "stories", "video", "shorts", "article", "poll", "poster", "photo_dump", "live", "forward"],"content_goal": ["awareness", "reach", "engagement", "trust", "value", "traffic", "sales", "community_growth"],"content_language": ["en", "uz", "uz_cyrl", "ru"],"idea_source": ["team", "audience_request", "event_feedback", "comments", "trend", "other_brand", "analytics", "ai_plan", "campaign", "capture_bot", "mcp"],"item_status": ["idea", "drafting", "in_review", "approved", "scheduled", "published", "archived"],"member_role": ["owner", "editor", "reviewer"],"metric_source": ["manual"],"onboarding_path": ["import", "scratch"],"option_label": ["typical", "bold", "rare"],"platform": ["telegram", "linkedin", "instagram", "youtube", "x"],"project_type": ["personal", "startup", "community", "other"],"rubric_color": ["butter", "rose", "sky", "lilac", "peach", "mint"],"rule_kind": ["never", "always", "style"],"rule_source": ["onboarding", "edit", "manual", "results"],"rule_status": ["proposed", "active", "dismissed"]
          }
        }
} as const
