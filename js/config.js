// Class server settings. Leave both empty for demo mode (saves and the class list stay in this browser).
// To go online: make a free Supabase project, run supabase/schema.sql in its SQL editor,
// then paste the Project URL and the API key (Project settings > API Keys: the legacy "anon" key or the "publishable" key) below.
// The anon key is meant to be public: students can only call the sd_* functions.
window.SD = window.SD || {};
SD.CONFIG = {
  supabaseUrl: "https://iopikgcnjigelgtiasly.supabase.co",
  supabaseKey: "sb_publishable_7_Mytfso4ObyTBIqSINWag_54MC8Ss4",
  coopHz: 8 // co-op updates per second (lower it if a big class hits the Supabase message limit)
};
