// Class server settings. Leave both empty for demo mode (saves and the class list stay in this browser).
// This is the school's shared Supabase project (Fundy Road Garage and Blomidon Millworks use it too; every game's
// tables have their own prefix, so they don't clash). To go online: run supabase/schema.sql in its SQL editor,
// then paste the Project URL and the API key (Project settings > API Keys: the legacy "anon" key or the "publishable" key) below.
// The anon key is meant to be public: students can only call the sd_* functions.
window.SD = window.SD || {};
SD.CONFIG = {
  supabaseUrl: "https://zifhqglitwbqfsomdndv.supabase.co",
  supabaseKey: "sb_publishable_ZnYAXhon3E0dDpH3BM7wQQ_W1BVBHbb",
  coopHz: 8 // co-op updates per second (lower it if a big class hits the Supabase message limit)
};
