\pset pager off
\echo '=== Row counts (users|orders|licenses|activations|models) ==='
SELECT
  (SELECT count(*) FROM "User")             AS users,
  (SELECT count(*) FROM "Order")            AS orders,
  (SELECT count(*) FROM "LicenseKey")       AS licenses,
  (SELECT count(*) FROM "DeviceActivation") AS activations,
  (SELECT count(*) FROM "HardwareModel")    AS models;

\echo ''
\echo '=== Seeded hardware models ==='
SELECT
  "sortOrder",
  category,
  name,
  "layoutCount" AS layouts
FROM "HardwareModel"
ORDER BY "sortOrder";

\echo ''
\echo '=== Tables present ==='
SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename;
