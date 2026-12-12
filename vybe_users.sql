-- VYBE production user import
-- Source: user.csv (local database export)
-- Excludes the local admin account (admin@vybe.com / ADMIN).
-- Existing production users are never updated or overwritten.
-- Email or UUID conflicts are skipped safely.
-- emailVerified is left to the database default (false); emailVerifiedAt defaults to NULL.

BEGIN;

WITH imported AS (
  INSERT INTO public.users
    (id, name, email, "passwordHash", role, status, "createdAt", "updatedAt")
  VALUES
  ('2e5a83e1-7a04-4b30-b574-af4802084fff', 'Riya Kapoor', 'user@vybe.com', '$2b$10$J/wxzJlR2EVdwrzbwZT.S.DJFENV0CE8CRimEcmkgJhGa.BzzJ0vy', 'USER', 'ACTIVE', '2026-12-12 11:56:50.625', '2026-12-12 13:04:54.803'),
  ('3b6c9957-5786-46c0-b646-afbe95a5062d', 'Ananya Sharma', 'e2e-1797076850850@vybe.test', '$2b$10$ZN8mrSxrhWO2mnjUFMasq.Mk7VCsDfR5xbDHHhdW5A7.DSDUxjgFO', 'USER', 'ACTIVE', '2026-12-12 12:00:59.325', '2026-12-12 12:00:59.325'),
  ('752ec47b-c130-4d47-bd78-35f02ffd48c6', 'Ananya Sharma', 'e2e-1797077379626@vybe.test', '$2b$10$r2plWEAb42FiER2TX3HiTuwu74aFwlOT2CMd3atm68oW0WQnGpJ0S', 'USER', 'ACTIVE', '2026-12-12 12:09:47.079', '2026-12-12 12:09:47.079'),
  ('9e92e7ee-12fa-44be-b389-6de1065ddf73', 'Ananya Sharma', 'e2e-1797077434420@vybe.test', '$2b$10$jOxs4ygkwOxnlk/FcU/ECu6oJoawcZGfBriCDstQ/UdYVwX/cmARi', 'USER', 'ACTIVE', '2026-12-12 12:10:36.829', '2026-12-12 12:10:36.829'),
  ('99107e7f-a57d-4d23-a3f0-627c6053a773', 'Pranjal Jaiswal', 'pkj15442@gmail.com', '$2b$10$uZ8Pa7WPOCJs2qKHyu3E8uU454ikcYHKoadfnZhw9q6Qe8d9MK2ie', 'USER', 'ACTIVE', '2026-12-12 12:12:22.452', '2026-12-12 12:12:22.452'),
  ('ff819551-54bb-4319-83e5-235b8c049c07', 'Ananya Sharma', 'e2e-1797078605984@vybe.test', '$2b$10$jOfAwMaJpsmyE//9B4wA7ed67fDpKr.M8DI3Z26ILp/xbBi7QlKnS', 'USER', 'ACTIVE', '2026-12-12 12:30:14.654', '2026-12-12 12:30:14.654'),
  ('5756e3dd-4834-48cd-a58d-3013ec7a2129', 'Ananya Sharma', 'e2e-1797078673492@vybe.test', '$2b$10$9Xs9Fg0USCd8p5mpDUPQi.HIZcMzJwGoYWfmg7NgsFBRGeAfzRTC2', 'USER', 'ACTIVE', '2026-12-12 12:31:15.852', '2026-12-12 12:31:15.852'),
  ('81e75ef9-b4da-424e-9f3e-e97423d7de2f', 'Neha Kulkarni', 'preview-1797078687632@vybe.test', '$2b$10$Dd8RkKzXKsuj4AXi1cD3cujGLPFOG4k9GRwDjZbWjtBeuKe0lw5gu', 'USER', 'ACTIVE', '2026-12-12 12:31:27.767', '2026-12-12 12:31:27.767'),
  ('5f564fa0-6808-461d-a9fa-3607cb2b9826', 'vaibhav', 'pranjaljaiswal501@gmail.com', '$2b$10$TpQfI2LfnnBhNsFcCH6dwuR6fjl/8sHwtDROkem0n8/aeynncwGk.', 'USER', 'ACTIVE', '2026-12-12 12:34:52.105', '2026-12-12 12:34:52.105'),
  ('a7ada55e-1a46-46e0-8ca2-a7451afba2e8', 'vj', 'dev.developer151@gmail.com', '$2b$10$Ms3VzboG3UQ5IHK.P.SOpucmsxy3w7KW7Fbw83mKpeHDGQKkrZjt6', 'USER', 'SUSPENDED', '2026-12-12 12:55:19.112', '2026-12-12 13:57:37.562'),
  ('4ef92fd2-7175-44f6-8f49-c4ba9145edbb', 'Ananya Sharma', 'e2e-1797081415160@vybe.test', '$2b$10$xkAmvBlbdmlUrEvwlevs0OGqIAqig8lJVF8Ubw6QMbVfEHQK4NH8u', 'USER', 'ACTIVE', '2026-12-12 13:17:03.281', '2026-12-12 13:17:03.281'),
  ('5f9261c1-639d-429b-b664-b5b2330b0847', 'Ananya Sharma', 'e2e-1797081840571@vybe.test', '$2b$10$J5Dj9g0ILoJDSfc5saEpxOUQY1K58jGlxSOgTL7ZuH.68q8sgJpyC', 'USER', 'ACTIVE', '2026-12-12 13:24:09.179', '2026-12-12 13:24:09.179'),
  ('a5b6640c-f621-4738-9326-cdd9a0c2eb6d', 'Vaibhav Mishra', 'vaibhavmishra2401@gmail.com', '$2b$10$ydD7p5eFqmxZQJjITdRxKe3ubcL8/T7LkH48np8QwWJNaSuZJpaHm', 'USER', 'ACTIVE', '2026-12-12 14:00:08.223', '2026-12-12 14:00:08.223')
  ON CONFLICT DO NOTHING
  RETURNING id
)
SELECT
  (SELECT COUNT(*) FROM imported) AS users_inserted,
  13::int AS local_users_considered_excluding_admin,
  13::int - (SELECT COUNT(*) FROM imported) AS skipped_due_to_existing_id_or_email;

COMMIT;

-- Verify total production users and ensure the production admin still exists.
SELECT COUNT(*) AS production_user_count FROM public.users;
SELECT id, name, email, role, status
FROM public.users
WHERE LOWER(email) = 'admin@vybe.com';
