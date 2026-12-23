// Public client configuration for Supabase Cloud Auth & Cross-Device Sync.
// Only the public Project URL and Publishable Key are safe in client code (RLS enforced on user_progress).
window.__DATAOPS_CLOUD_CONFIG__ = Object.assign(
  {
    supabaseUrl: "https://enhkaiefyagtqkwdawaw.supabase.co",
    supabaseAnonKey: "sb_publishable_xFq89rY4UZDy79cpp9m_-Q_oV3Sd3GR",
    providerName: "Supabase Cloud Sync"
  },
  window.__DATAOPS_CLOUD_CONFIG__ || {}
);
