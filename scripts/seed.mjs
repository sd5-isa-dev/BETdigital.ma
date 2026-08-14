// scripts/seed.mjs
//
// Populates a Supabase project with realistic BETdigital demo data:
// a workspace, 8 team members (+1 pending invite), 5 projects, tasks,
// documents, plans and partners. Task/document dates are generated relative
// to "today" so the dashboard's "upcoming deadlines" and "recent activity"
// panels look alive no matter when you run this.
//
// Usage:
//   1. Fill in .env.local (or .env) with NEXT_PUBLIC_SUPABASE_URL and
//      SUPABASE_SERVICE_ROLE_KEY (Settings → API in your Supabase project).
//   2. Run the three SQL files in supabase/migrations against your project
//      (via `supabase db push` or pasting them into the SQL editor, in order).
//   3. npm run seed
//
// Safe to re-run: if a workspace with slug "betdigital" already exists, the
// script exits without creating duplicates.

import "dotenv/config";
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD || "BETdigital2026!";

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error(
    "\n❌ Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.\n" +
      "   Copy .env.example to .env.local and fill in your Supabase project's values first.\n"
  );
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// ---------------------------------------------------------------------------
// Date helpers — everything is generated relative to "now" so the demo
// always looks current.
// ---------------------------------------------------------------------------
const DAY_MS = 86400000;
function daysFromNow(n) {
  return new Date(Date.now() + n * DAY_MS).toISOString().slice(0, 10);
}
function minutesAgo(n) {
  return new Date(Date.now() - n * 60000).toISOString();
}
function hoursAgo(n) {
  return minutesAgo(n * 60);
}
function daysAgo(n) {
  return minutesAgo(n * 60 * 24);
}

// ---------------------------------------------------------------------------
// 1. Demo users
// ---------------------------------------------------------------------------
const PEOPLE = [
  { email: "yassine@betdigital.ma", fullName: "Yassine Bennani", role: "admin", jobTitle: "Ingénieur Structure", department: "Structure", status: "online", lastActive: minutesAgo(5) },
  { email: "amine.elk@betdigital.ma", fullName: "Amine El Khalifi", role: "editor", jobTitle: "Architecte", department: "Architecture", status: "online", lastActive: minutesAgo(15) },
  { email: "hassan.m@betdigital.ma", fullName: "Hassan Mounir", role: "editor", jobTitle: "Ingénieur Fluides", department: "Fluides", status: "online", lastActive: hoursAgo(1) },
  { email: "salma.r@betdigital.ma", fullName: "Salma Rahmouni", role: "project_manager", jobTitle: "Chef de projet", department: "Gestion de projet", status: "online", lastActive: minutesAgo(30) },
  { email: "mehdi.b@betdigital.ma", fullName: "Mehdi Bakkali", role: "editor", jobTitle: "Ingénieur Structure", department: "Structure", status: "away", lastActive: hoursAgo(3) },
  { email: "laila.t@betdigital.ma", fullName: "Laila Tazi", role: "viewer", jobTitle: "Dessinatrice Projeteuse", department: "BIM", status: "online", lastActive: hoursAgo(2) },
  { email: "khalid.z@betdigital.ma", fullName: "Khalid Zaidi", role: "viewer", jobTitle: "Économiste", department: "Économie", status: "offline", lastActive: daysAgo(1) },
  { email: "omar.d@betdigital.ma", fullName: "Omar Doukkali", role: "editor", jobTitle: "Ingénieur Électricité", department: "Électricité", status: "online", lastActive: minutesAgo(20) },
];

const PENDING_INVITE_EMAIL = "n.adia@betdigital.ma";

// Client-portal demo accounts — these are NOT workspace members. They only
// ever see the specific project(s) linked via project_clients.
const CLIENTS = [
  { email: "client.alomrane@example.com", fullName: "Fatima Zahra Idrissi", company: "Société Al Omrane" },
  { email: "client.cosumar@example.com", fullName: "Réda Benjelloun", company: "Cosumar" },
];

async function findUserByEmail(email) {
  // supabase-js v2 has no getUserByEmail admin helper, so page through.
  let page = 1;
  while (true) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const found = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (found) return found;
    if (data.users.length < 200) return null;
    page += 1;
  }
}

async function ensureUser(person) {
  const existing = await findUserByEmail(person.email);
  if (existing) return existing;

  const { data, error } = await supabase.auth.admin.createUser({
    email: person.email,
    password: DEMO_PASSWORD,
    email_confirm: true,
    user_metadata: { full_name: person.fullName },
  });
  if (error) throw new Error(`Failed to create ${person.email}: ${error.message}`);
  return data.user;
}

async function main() {
  console.log("🌱 Seeding BETdigital demo data...\n");

  const { data: existingWorkspace } = await supabase.from("workspaces").select("id").eq("slug", "betdigital").maybeSingle();

  if (existingWorkspace) {
    console.log("⚠️  A workspace with slug 'betdigital' already exists — skipping to avoid duplicates.");
    console.log(`   Workspace id: ${existingWorkspace.id}`);
    process.exit(0);
  }

  // --- Users -----------------------------------------------------------
  console.log("Creating demo users...");
  const users = {};
  for (const person of PEOPLE) {
    const user = await ensureUser(person);
    users[person.email] = { ...person, id: user.id };
    console.log(`  ✓ ${person.fullName} <${person.email}>`);
  }
  const yassine = users["yassine@betdigital.ma"];

  console.log("\nCreating client-portal demo accounts...");
  const clients = {};
  for (const c of CLIENTS) {
    const user = await ensureUser({ email: c.email, fullName: c.fullName });
    clients[c.email] = { ...c, id: user.id };
    console.log(`  ✓ ${c.fullName} <${c.email}> (${c.company})`);
  }

  // --- Workspace ---------------------------------------------------------
  console.log("\nCreating workspace...");
  const { data: workspace, error: wsError } = await supabase
    .from("workspaces")
    .insert({ name: "BETdigital", slug: "betdigital", storage_limit_gb: 200, created_by: yassine.id })
    .select()
    .single();
  if (wsError) throw wsError;
  console.log(`  ✓ ${workspace.name} (${workspace.id})`);

  // --- Members -------------------------------------------------------------
  console.log("\nAdding members...");
  const memberRows = Object.values(users).map((p) => ({
    workspace_id: workspace.id,
    user_id: p.id,
    role: p.role,
    job_title: p.jobTitle,
    department: p.department,
    status: p.status,
    last_active_at: p.lastActive,
    joined_at: daysAgo(Math.floor(Math.random() * 60) + 5),
  }));
  const { data: members, error: memberError } = await supabase.from("workspace_members").insert(memberRows).select();
  if (memberError) throw memberError;
  const memberByEmail = Object.fromEntries(members.map((m) => [Object.values(users).find((u) => u.id === m.user_id).email, m]));
  console.log(`  ✓ ${members.length} members added`);

  // --- Pending invitation --------------------------------------------------
  await supabase.from("workspace_invitations").insert({
    workspace_id: workspace.id,
    email: PENDING_INVITE_EMAIL,
    role: "editor",
    invited_by: yassine.id,
    status: "pending",
  });
  console.log(`  ✓ Pending invitation for ${PENDING_INVITE_EMAIL}`);

  // --- Projects ------------------------------------------------------------
  console.log("\nCreating projects...");
  const projectDefs = [
    {
      key: "immeuble",
      reference: "PRJ-2024-126",
      name: "Construction Immeuble R+5",
      client: "Société Al Omrane",
      location: "Casablanca, Maroc",
      status: "in_progress",
      progress: 75,
      start_date: daysFromNow(-200),
      end_date: daysFromNow(320),
    },
    {
      key: "villa",
      reference: "PRJ-2024-131",
      name: "Villa Moderne",
      client: "Particulier — famille Chraibi",
      location: "Rabat, Maroc",
      status: "in_progress",
      progress: 60,
      start_date: daysFromNow(-140),
      end_date: daysFromNow(90),
    },
    {
      key: "bureau",
      reference: "PRJ-2024-138",
      name: "Bureau Administratif",
      client: "Ministère de l'Équipement",
      location: "Rabat, Maroc",
      status: "in_progress",
      progress: 45,
      start_date: daysFromNow(-100),
      end_date: daysFromNow(180),
    },
    {
      key: "route",
      reference: "PRJ-2024-142",
      name: "Infrastructure Routière",
      client: "Commune de Salé",
      location: "Salé, Maroc",
      status: "in_progress",
      progress: 30,
      start_date: daysFromNow(-60),
      end_date: daysFromNow(240),
    },
    {
      key: "hangar",
      reference: "PRJ-2024-145",
      name: "Hangar Industriel",
      client: "Cosumar",
      location: "El Jadida, Maroc",
      status: "planning",
      progress: 20,
      start_date: daysFromNow(-30),
      end_date: daysFromNow(300),
    },
  ];

  const { data: projects, error: projectError } = await supabase
    .from("projects")
    .insert(projectDefs.map(({ key, ...p }) => ({ ...p, workspace_id: workspace.id, created_by: yassine.id })))
    .select();
  if (projectError) throw projectError;
  const projectByKey = Object.fromEntries(projectDefs.map((def, i) => [def.key, projects[i]]));
  console.log(`  ✓ ${projects.length} projects created`);

  // --- Client portal: link clients to "their" projects, assign a
  // technician, advance the phase, and seed a short chat history ---------
  console.log("\nWiring up the client portal demo...");

  const alOmrane = clients["client.alomrane@example.com"];
  const cosumar = clients["client.cosumar@example.com"];
  const immeuble = projectByKey["immeuble"];
  const hangar = projectByKey["hangar"];

  await supabase.from("project_clients").insert([
    { project_id: immeuble.id, client_user_id: alOmrane.id },
    { project_id: hangar.id, client_user_id: cosumar.id },
  ]);

  await supabase
    .from("projects")
    .update({ assigned_technician_id: memberByEmail["yassine@betdigital.ma"].id, phase: "production" })
    .eq("id", immeuble.id);

  await supabase.from("projects").update({ phase: "quote" }).eq("id", hangar.id);

  const chatMessages = [
    { sender: alOmrane.id, role: "client", body: "Bonjour, avez-vous bien reçu notre cahier des charges et les plans du terrain ?" },
    { sender: yassine.id, role: "team", body: "Bonjour, oui bien reçus. Nous démarrons l'étude structurelle cette semaine." },
    { sender: alOmrane.id, role: "client", body: "Parfait, merci. Avez-vous une estimation de délai pour les plans d'exécution ?" },
    { sender: yassine.id, role: "team", body: "Nous visons une première version sous 3 semaines, je vous tiens informé." },
  ];
  for (let i = 0; i < chatMessages.length; i++) {
    const m = chatMessages[i];
    await supabase.from("project_messages").insert({
      project_id: immeuble.id,
      sender_id: m.sender,
      sender_role: m.role,
      body: m.body,
      created_at: hoursAgo((chatMessages.length - i) * 6),
    });
  }
  console.log(`  ✓ 2 client accounts linked, 1 technician assigned, ${chatMessages.length} chat messages seeded`);

  // --- Project staffing ------------------------------------------------
  console.log("\nStaffing projects...");
  const staffing = [
    ["immeuble", ["yassine@betdigital.ma", "amine.elk@betdigital.ma", "hassan.m@betdigital.ma", "salma.r@betdigital.ma"]],
    ["villa", ["hassan.m@betdigital.ma", "amine.elk@betdigital.ma"]],
    ["bureau", ["amine.elk@betdigital.ma", "omar.d@betdigital.ma"]],
    ["route", ["khalid.z@betdigital.ma", "yassine@betdigital.ma"]],
    ["hangar", ["yassine@betdigital.ma", "mehdi.b@betdigital.ma"]],
  ];
  const staffingRows = staffing.flatMap(([key, emails]) =>
    emails.map((email) => ({ project_id: projectByKey[key].id, member_id: memberByEmail[email].id }))
  );
  await supabase.from("project_members").insert(staffingRows);
  console.log(`  ✓ ${staffingRows.length} staffing assignments`);

  // --- Tasks -----------------------------------------------------------
  console.log("\nCreating tasks...");
  const taskDefs = [
    { project: "immeuble", title: "Vérification des fondations", description: "Revoir les plans de fondation et valider les calculs de charge.", assignee: "amine.elk@betdigital.ma", status: "done", priority: "high", due: daysFromNow(-3) },
    { project: "villa", title: "Modélisation 3D", description: "Créer le modèle 3D complet de la villa pour validation client.", assignee: "hassan.m@betdigital.ma", status: "in_progress", priority: "medium", due: daysFromNow(4) },
    { project: "immeuble", title: "Réunion de chantier", description: "Point hebdomadaire avec l'équipe et le maître d'ouvrage.", assignee: "yassine@betdigital.ma", status: "planned", priority: "high", due: daysFromNow(1) },
    { project: "bureau", title: "Plans d'exécution", description: "Préparer les plans d'exécution pour le second œuvre.", assignee: "amine.elk@betdigital.ma", status: "in_progress", priority: "medium", due: daysFromNow(9) },
    { project: "villa", title: "Étude électrique", description: "Conception du réseau électrique basse tension.", assignee: "hassan.m@betdigital.ma", status: "todo", priority: "low", due: daysFromNow(12) },
    { project: "immeuble", title: "Validation client", description: "Soumettre les plans finaux pour validation du client.", assignee: "salma.r@betdigital.ma", status: "planned", priority: "high", due: daysFromNow(19) },
    { project: "hangar", title: "Étude structurelle", description: "Calculs et vérifications de la charpente métallique.", assignee: "yassine@betdigital.ma", status: "in_progress", priority: "high", due: daysFromNow(21) },
    { project: "villa", title: "Dossier de permis", description: "Préparer le dossier complet de demande de permis de construire.", assignee: "amine.elk@betdigital.ma", status: "todo", priority: "medium", due: daysFromNow(24) },
    { project: "route", title: "Étude géotechnique", description: "Analyse du sol sur le tracé prévu.", assignee: "khalid.z@betdigital.ma", status: "todo", priority: "medium", due: daysFromNow(15) },
    { project: "bureau", title: "Étude thermique RT", description: "Vérification de la conformité thermique du bâtiment.", assignee: "omar.d@betdigital.ma", status: "todo", priority: "low", due: daysFromNow(28) },
  ];

  for (const t of taskDefs) {
    await supabase.from("tasks").insert({
      workspace_id: workspace.id,
      project_id: projectByKey[t.project].id,
      title: t.title,
      description: t.description,
      assignee_id: memberByEmail[t.assignee].id,
      status: t.status,
      priority: t.priority,
      due_date: t.due,
      created_by: yassine.id,
      created_at: daysAgo(Math.floor(Math.random() * 10) + 1),
    });
  }
  console.log(`  ✓ ${taskDefs.length} tasks created`);

  // --- Documents (metadata only — no binary files in the demo seed) ------
  console.log("\nCreating documents...");
  const documentDefs = [
    { project: "immeuble", folder: "Plans", name: "Plan_Architecture_RDC.pdf", type: "PDF", size: 3.2, uploader: "yassine@betdigital.ma" },
    { project: "immeuble", folder: "Plans", name: "Plan_Structure_R+5.dwg", type: "DWG", size: 8.7, uploader: "amine.elk@betdigital.ma" },
    { project: "immeuble", folder: "Rapports", name: "Rapport_Étude_Structure.docx", type: "DOCX", size: 2.4, uploader: "hassan.m@betdigital.ma" },
    { project: "bureau", folder: "Finances", name: "Estimation_Budget.xlsx", type: "XLSX", size: 1.1, uploader: "salma.r@betdigital.ma" },
    { project: "immeuble", folder: "Administratif", name: "Dossier_Permis_Construire.pdf", type: "PDF", size: 4.6, uploader: "yassine@betdigital.ma" },
    { project: "villa", folder: "Réunions", name: "Compte_Rendu_Reunion.docx", type: "DOCX", size: 1.6, uploader: "amine.elk@betdigital.ma" },
    { project: "immeuble", folder: "Calculs", name: "Note_de_Calcul_Fondations.pdf", type: "PDF", size: 5.3, uploader: "hassan.m@betdigital.ma" },
    { project: "villa", folder: "Photos", name: "Photos_Chantier_Juillet.pdf", type: "PDF", size: 12.4, uploader: "yassine@betdigital.ma" },
    { project: "route", folder: "Rapports", name: "Rapport_Etude_Geotechnique.pdf", type: "PDF", size: 6.8, uploader: "khalid.z@betdigital.ma" },
    { project: "bureau", folder: "Plans", name: "Plan_Electricite.dwg", type: "DWG", size: 4.9, uploader: "omar.d@betdigital.ma" },
  ];

  for (const d of documentDefs) {
    await supabase.from("documents").insert({
      workspace_id: workspace.id,
      project_id: projectByKey[d.project].id,
      folder: d.folder,
      name: d.name,
      file_type: d.type,
      size_bytes: Math.round(d.size * 1024 ** 2),
      storage_path: null,
      uploaded_by: memberByEmail[d.uploader].user_id,
      created_at: daysAgo(Math.floor(Math.random() * 7)),
    });
  }
  console.log(`  ✓ ${documentDefs.length} documents created`);

  // --- Plans -------------------------------------------------------------
  console.log("\nCreating plans...");
  const planDefs = [
    { project: "immeuble", name: "Plan_Architecture_RDC.pdf", category: "Architecture", type: "PDF", size: 3.2, starred: true },
    { project: "immeuble", name: "Plan_Architecture_R+5.pdf", category: "Architecture", type: "PDF", size: 4.1, starred: true },
    { project: "immeuble", name: "Plan_Structure_R+5.dwg", category: "Structure", type: "DWG", size: 8.7, starred: true },
    { project: "immeuble", name: "Plan_Fondation.dwg", category: "Structure", type: "DWG", size: 6.1, starred: true },
    { project: "villa", name: "Coupe_AA.pdf", category: "Architecture", type: "PDF", size: 2.7, starred: true },
    { project: "villa", name: "Plan_Masse.dwg", category: "Architecture", type: "DWG", size: 5.3, starred: false },
    { project: "bureau", name: "Plan_Electricite.dwg", category: "Électricité", type: "DWG", size: 4.9, starred: false },
    { project: "bureau", name: "Plan_Plomberie.pdf", category: "Plomberie", type: "PDF", size: 3.8, starred: false },
  ];

  for (const p of planDefs) {
    await supabase.from("plans").insert({
      workspace_id: workspace.id,
      project_id: projectByKey[p.project].id,
      name: p.name,
      category: p.category,
      file_type: p.type,
      size_bytes: Math.round(p.size * 1024 ** 2),
      storage_path: null,
      thumbnail_path: null,
      is_starred: p.starred,
      uploaded_by: yassine.id,
      created_at: daysAgo(Math.floor(Math.random() * 7)),
    });
  }
  console.log(`  ✓ ${planDefs.length} plans created`);

  // --- Partners ------------------------------------------------------------
  console.log("\nCreating partners...");
  const partnerDefs = [
    { name: "Ciments du Maroc", category: "Fournisseur", contact: "Rachid Alaoui", email: "contact@cimentsmaroc.ma", phone: "+212 522 00 00 01" },
    { name: "ElecPro Maroc", category: "Sous-traitant — Électricité", contact: "Nabil Fassi", email: "contact@elecpro.ma", phone: "+212 522 00 00 02" },
    { name: "GéoStudy Maroc", category: "Bureau d'études — Géotechnique", contact: "Imane Sabri", email: "contact@geostudy.ma", phone: "+212 522 00 00 03" },
    { name: "Société Al Omrane", category: "Client", contact: "Fatima Zahra Idrissi", email: "contact@alomrane.ma", phone: "+212 522 00 00 04" },
  ];

  for (const p of partnerDefs) {
    await supabase.from("partners").insert({
      workspace_id: workspace.id,
      name: p.name,
      category: p.category,
      contact_name: p.contact,
      email: p.email,
      phone: p.phone,
      created_by: yassine.id,
    });
  }
  console.log(`  ✓ ${partnerDefs.length} partners created`);

  console.log("\n✅ Done! Sign in with any of the emails below and the shared demo password.\n");
  console.log(`   Password: ${DEMO_PASSWORD}\n`);
  console.log("   Team (sign in at /auth/signin):");
  for (const p of PEOPLE) console.log(`     ${p.email.padEnd(28)} ${p.role}`);
  console.log("\n   Clients (sign in at /client/signin):");
  for (const c of CLIENTS) console.log(`     ${c.email.padEnd(28)} ${c.company}`);
  console.log("");
}

main().catch((err) => {
  console.error("\n❌ Seed failed:", err.message ?? err);
  process.exit(1);
});
