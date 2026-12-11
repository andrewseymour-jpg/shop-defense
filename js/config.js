// Class server settings. Leave both empty for demo mode (saves and the class list stay in this browser).
// To go online: make a free Supabase project, run supabase/schema.sql in its SQL editor,
// then paste the Project URL and the anon public key (Project settings > API) below.
// The anon key is meant to be public: students can only call the sd_* functions.
window.SD = window.SD || {};
SD.CONFIG = {
  supabaseUrl: "",
  supabaseKey: "",
  coopHz: 8 // co-op updates per second (lower it if a big class hits the Supabase message limit)
};
