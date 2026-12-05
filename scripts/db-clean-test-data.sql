\pset pager off

\echo '=== Before cleanup ==='
SELECT
  (SELECT count(*) FROM "User")             AS users,
  (SELECT count(*) FROM "Order")            AS orders,
  (SELECT count(*) FROM "LicenseKey")       AS licenses,
  (SELECT count(*) FROM "DeviceActivation") AS activations;

-- Remove only records created by automated verification runs, identified by
-- their reserved test domains. Real customer data is never touched.
DELETE FROM "Order"
WHERE "customerEmail" LIKE '%@schematicsboard.test';

DELETE FROM "User"
WHERE email LIKE '%@schematicsboard.test';

\echo ''
\echo '=== After cleanup ==='
SELECT
  (SELECT count(*) FROM "User")             AS users,
  (SELECT count(*) FROM "Order")            AS orders,
  (SELECT count(*) FROM "LicenseKey")       AS licenses,
  (SELECT count(*) FROM "DeviceActivation") AS activations,
  (SELECT count(*) FROM "HardwareModel")    AS models;
