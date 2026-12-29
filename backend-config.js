/* ═══════════════════════════════════════════════════════════════
   REVSTIQ — Backend Database Configuration (Supabase REST API)
   Fill in your Supabase Project URL and public anon key (with RLS
   insert-only policy for public visitors; see supabase_visits_schema.sql).
   Leave blank to run in local-browser mode.
   ═══════════════════════════════════════════════════════════════ */

(function (global) {
  'use strict';

  global.REVSTIQ_BACKEND_CONFIG = {
    supabaseUrl: '',
    supabaseAnonKey: '',
    tableName: 'revstiq_visits'
  };
})(window);
