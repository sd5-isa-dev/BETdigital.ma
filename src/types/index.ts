// ============================================================================
// Domain types — hand-written to mirror supabase/migrations/0001_schema.sql.
//
// We deliberately don't use Supabase's generated `Database` generic type on
// the client (`createClient<Database>()`); instead every function in
// src/lib/data / src/lib/actions declares its own return type using these
// interfaces. This keeps the Supabase client generic-free (simpler, fewer
// version-coupling issues) while every call site the app actually touches
// stays fully typed.
// ============================================================================

export type MemberRole = "admin" | "editor" | "project_manager" | "viewer";
export type MemberStatus = "online" | "away" | "offline";
export type InvitationStatus = "pending" | "accepted" | "revoked";
export type ProjectStatus = "planning" | "in_progress" | "on_hold" | "completed";
export type ProjectPhase = "submitted" | "quote" | "production" | "review" | "delivered";
export type TaskStatus = "todo" | "planned" | "in_progress" | "done";
export type TaskPriority = "low" | "medium" | "high";
export type MessageSenderRole = "client" | "team";

export interface Profile {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  created_at: string;
}

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  storage_limit_gb: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface WorkspaceMember {
  id: string;
  workspace_id: string;
  user_id: string;
  role: MemberRole;
  job_title: string | null;
  department: string | null;
  status: MemberStatus;
  last_active_at: string;
  joined_at: string;
  profile: Profile | null;
  /** Present only on rows returned by team/data.ts, computed server-side. */
  project_count?: number;
}

export interface WorkspaceInvitation {
  id: string;
  workspace_id: string;
  email: string;
  role: MemberRole;
  invited_by: string | null;
  status: InvitationStatus;
  created_at: string;
  responded_at: string | null;
}

export interface Project {
  id: string;
  workspace_id: string;
  reference: string | null;
  name: string;
  client: string | null;
  location: string | null;
  status: ProjectStatus;
  phase: ProjectPhase;
  progress: number;
  start_date: string | null;
  end_date: string | null;
  assigned_technician_id: string | null;
  client_notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  /** Computed server-side on list views. */
  member_count?: number;
  task_count?: number;
  document_count?: number;
  assigned_technician?: (Pick<WorkspaceMember, "id" | "job_title"> & { profile: Profile | null }) | null;
  owning_client?: Profile | null;
  is_client_submitted?: boolean;
}

export interface ProjectClientLink {
  project_id: string;
  client_user_id: string;
  created_at: string;
}

export interface ProjectMessage {
  id: string;
  project_id: string;
  sender_id: string;
  sender_role: MessageSenderRole;
  body: string;
  created_at: string;
  sender: Profile | null;
}

export interface Task {
  id: string;
  workspace_id: string;
  project_id: string | null;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  assignee_id: string | null;
  due_date: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
  project: Pick<Project, "id" | "name"> | null;
  assignee: (Pick<WorkspaceMember, "id" | "job_title"> & { profile: Profile | null }) | null;
}

export interface DocumentRow {
  id: string;
  workspace_id: string;
  project_id: string | null;
  folder: string;
  name: string;
  file_type: string;
  size_bytes: number;
  storage_path: string | null;
  visible_to_client: boolean;
  uploaded_by: string | null;
  created_at: string;
  project: Pick<Project, "id" | "name"> | null;
  uploader: Profile | null;
}

export interface PlanRow {
  id: string;
  workspace_id: string;
  project_id: string | null;
  name: string;
  category: string | null;
  file_type: string;
  size_bytes: number;
  storage_path: string | null;
  thumbnail_path: string | null;
  thumbnail_url?: string | null;
  is_starred: boolean;
  visible_to_client: boolean;
  uploaded_by: string | null;
  created_at: string;
  project: Pick<Project, "id" | "name"> | null;
}

export interface Partner {
  id: string;
  workspace_id: string;
  name: string;
  category: string | null;
  contact_name: string | null;
  email: string | null;
  phone: string | null;
  created_by: string | null;
  created_at: string;
}

export interface ActivityEntry {
  id: string;
  workspace_id: string;
  actor_id: string | null;
  verb: string;
  target_label: string | null;
  project_id: string | null;
  created_at: string;
  actor: Profile | null;
  project: Pick<Project, "id" | "name"> | null;
}

export interface StorageUsage {
  workspace_id: string;
  documents_bytes: number;
  plans_bytes: number;
}

export interface WorkspaceContext {
  workspace: Workspace;
  member: WorkspaceMember;
}

export interface ClientContext {
  profile: Profile;
  email: string;
}
