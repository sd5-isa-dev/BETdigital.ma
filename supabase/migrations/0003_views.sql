-- ============================================================================
-- BETdigital — Reporting views
-- ============================================================================

create or replace view public.project_stats
  with (security_invoker = true) as
select
  p.id as project_id,
  (select count(*) from public.project_members pm where pm.project_id = p.id) as member_count,
  (select count(*) from public.tasks t where t.project_id = p.id) as task_count,
  (select count(*) from public.documents d where d.project_id = p.id) as document_count
from public.projects p;
