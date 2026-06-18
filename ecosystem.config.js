// PM2 Ecosystem Config — LexBharat
// Docs: https://pm2.keymetrics.io/docs/usage/application-declaration/

module.exports = {
  apps: [
    {
      name:         'lexbharat',
      script:       'server.js',
      cwd:          '/var/www/lexbharat',

      // ── Cluster mode — uses both VPS CPU cores ────────────────
      instances:    2,
      exec_mode:    'cluster',

      // ── Environment ──────────────────────────────────────────
      env_production: {
        NODE_ENV: 'production',
        PORT:     5000,
      },

      // ── Auto-restart on crash ─────────────────────────────────
      watch:        false,
      max_memory_restart: '1G',
      restart_delay:      3000,
      max_restarts:       10,

      // ── Logging ───────────────────────────────────────────────
      log_date_format:  'YYYY-MM-DD HH:mm:ss',
      error_file:       '/var/log/pm2/lexbharat-error.log',
      out_file:         '/var/log/pm2/lexbharat-out.log',
      merge_logs:       true,

      // ── Graceful shutdown ─────────────────────────────────────
      kill_timeout:     5000,
      listen_timeout:   8000,
    },
  ],
};
