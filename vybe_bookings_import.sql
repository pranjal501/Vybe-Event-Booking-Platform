-- VYBE bookings import: 15 local bookings.
-- Resolves local user IDs through email and local event IDs through eventCode.
-- Does not alter users, events, or event seat counts.
-- Safe to rerun: existing booking IDs are left unchanged.

BEGIN;

CREATE TEMP TABLE vybe_src_users (local_id uuid, email text) ON COMMIT DROP;
INSERT INTO vybe_src_users VALUES
    ('2e5a83e1-7a04-4b30-b574-af4802084fff'::uuid, 'user@vybe.com'),
    ('3b6c9957-5786-46c0-b646-afbe95a5062d'::uuid, 'e2e-1797076850850@vybe.test'),
    ('752ec47b-c130-4d47-bd78-35f02ffd48c6'::uuid, 'e2e-1797077379626@vybe.test'),
    ('9e92e7ee-12fa-44be-b389-6de1065ddf73'::uuid, 'e2e-1797077434420@vybe.test'),
    ('99107e7f-a57d-4d23-a3f0-627c6053a773'::uuid, 'pkj15442@gmail.com'),
    ('ff819551-54bb-4319-83e5-235b8c049c07'::uuid, 'e2e-1797078605984@vybe.test'),
    ('5756e3dd-4834-48cd-a58d-3013ec7a2129'::uuid, 'e2e-1797078673492@vybe.test'),
    ('81e75ef9-b4da-424e-9f3e-e97423d7de2f'::uuid, 'preview-1797078687632@vybe.test'),
    ('5f564fa0-6808-461d-a9fa-3607cb2b9826'::uuid, 'pranjaljaiswal501@gmail.com'),
    ('a7ada55e-1a46-46e0-8ca2-a7451afba2e8'::uuid, 'dev.developer151@gmail.com'),
    ('4ef92fd2-7175-44f6-8f49-c4ba9145edbb'::uuid, 'e2e-1797081415160@vybe.test'),
    ('5f9261c1-639d-429b-b664-b5b2330b0847'::uuid, 'e2e-1797081840571@vybe.test'),
    ('a5b6640c-f621-4738-9326-cdd9a0c2eb6d'::uuid, 'vaibhavmishra2401@gmail.com');

CREATE TEMP TABLE vybe_src_events (local_id uuid, event_code text) ON COMMIT DROP;
INSERT INTO vybe_src_events VALUES
    ('4aaa7567-d5b9-4a96-a803-5cae52a8aa51'::uuid, 'VYBE-ART-601'),
    ('c82a24b6-625f-408b-8d20-270a44099491'::uuid, 'VYBE-ART-602'),
    ('e934165c-e0f8-4716-b7b6-5b476e84417c'::uuid, 'VYBE-CNF-501'),
    ('f5fd23dc-f23f-409a-a563-49846969942a'::uuid, 'VYBE-CNF-502'),
    ('775586e3-a4fa-4f4d-ac37-6b578ae1265e'::uuid, 'VYBE-E2E-20633'),
    ('0ca670ae-84a7-4050-a660-cb701e0e4b98'::uuid, 'VYBE-E2E-26054'),
    ('79c8751e-00e5-4b4b-85b3-efa161aa26c1'::uuid, 'VYBE-E2E-51841'),
    ('b9f0e31c-041e-40ed-8465-57974af4b672'::uuid, 'VYBE-E2E-60594'),
    ('b55456ff-fc2f-4bb9-a168-c3fcf3b80e02'::uuid, 'VYBE-E2E-78407'),
    ('1f0c6baa-5941-4eb6-855a-7a5f58e8d298'::uuid, 'VYBE-E2E-88495'),
    ('9b89f6fe-32fc-4cf8-9512-d7bf935e2a40'::uuid, 'VYBE-MUS-101'),
    ('c87f0f75-cc4d-4bcc-9626-71efe4191c57'::uuid, 'VYBE-MUS-102'),
    ('e1f9cee3-3b3f-4a53-8dd6-487893220e18'::uuid, 'VYBE-MUS-103'),
    ('9f8eb476-7d3b-4623-8f4b-1bbeee37605e'::uuid, 'VYBE-MUS-104'),
    ('dd7f0250-adba-4102-8256-674165d56626'::uuid, 'VYBE-SPT-301'),
    ('ba2ed7cf-2c5d-4650-8158-7dd225bc13ae'::uuid, 'VYBE-SPT-302'),
    ('34fa8340-61d0-4898-85cd-24d35054733f'::uuid, 'VYBE-SPT-303'),
    ('a6ad9553-eab8-4857-b16d-fd4c96f9b461'::uuid, 'VYBE-TECH-201'),
    ('668534e1-3506-49d8-bcf5-2d40093569cb'::uuid, 'VYBE-TECH-202'),
    ('5b01ec80-1ac1-4004-aa37-322681b3ef0e'::uuid, 'VYBE-TECH-203'),
    ('ce51ce35-df73-48e4-a717-44ce51f411ec'::uuid, 'VYBE-THR-401'),
    ('229f04eb-70ff-4871-9900-497757cfa745'::uuid, 'VYBE-THR-402');

CREATE TEMP TABLE vybe_src_bookings (
    id uuid, local_user_id uuid, local_event_id uuid,
    tickets integer, total_price numeric(10,2), status "BookingStatus",
    booked_at timestamp, cancelled_at timestamp, created_at timestamp, updated_at timestamp
) ON COMMIT DROP;
INSERT INTO vybe_src_bookings VALUES
    ('2be4b557-59bb-4cde-bbc1-334f2f988b64'::uuid, '2e5a83e1-7a04-4b30-b574-af4802084fff'::uuid, '9b89f6fe-32fc-4cf8-9512-d7bf935e2a40'::uuid, 2, 2998::numeric, 'CONFIRMED'::"BookingStatus", '2026-12-12 11:56:50.654'::timestamp, NULL, '2026-12-12 11:56:50.654'::timestamp, '2026-12-12 11:56:50.654'::timestamp),
    ('b4129dc5-cc8f-498b-b1bf-bfd9e884caf3'::uuid, '2e5a83e1-7a04-4b30-b574-af4802084fff'::uuid, 'a6ad9553-eab8-4857-b16d-fd4c96f9b461'::uuid, 1, 3999::numeric, 'CONFIRMED'::"BookingStatus", '2026-12-12 11:56:50.657'::timestamp, NULL, '2026-12-12 11:56:50.657'::timestamp, '2026-12-12 11:56:50.657'::timestamp),
    ('c14ab8f7-aca1-4723-92f8-03bb0a6cf840'::uuid, '3b6c9957-5786-46c0-b646-afbe95a5062d'::uuid, '9b89f6fe-32fc-4cf8-9512-d7bf935e2a40'::uuid, 2, 2998::numeric, 'CANCELLED'::"BookingStatus", '2026-12-12 12:01:00.057'::timestamp, '2026-12-12 12:01:00.355'::timestamp, '2026-12-12 12:01:00.057'::timestamp, '2026-12-12 12:01:00.358'::timestamp),
    ('2bbea606-bfbc-461b-a584-b080b7b8de9f'::uuid, '752ec47b-c130-4d47-bd78-35f02ffd48c6'::uuid, '9b89f6fe-32fc-4cf8-9512-d7bf935e2a40'::uuid, 2, 2998::numeric, 'CANCELLED'::"BookingStatus", '2026-12-12 12:09:47.881'::timestamp, '2026-12-12 12:09:48.198'::timestamp, '2026-12-12 12:09:47.881'::timestamp, '2026-12-12 12:09:48.201'::timestamp),
    ('1a12870b-305c-405a-84b3-85d72cf2a863'::uuid, '9e92e7ee-12fa-44be-b389-6de1065ddf73'::uuid, '9b89f6fe-32fc-4cf8-9512-d7bf935e2a40'::uuid, 2, 2998::numeric, 'CANCELLED'::"BookingStatus", '2026-12-12 12:10:38.068'::timestamp, '2026-12-12 12:10:38.348'::timestamp, '2026-12-12 12:10:38.068'::timestamp, '2026-12-12 12:10:38.35'::timestamp),
    ('0c142162-5f2b-4013-9ccd-0b7e35bdc259'::uuid, '2e5a83e1-7a04-4b30-b574-af4802084fff'::uuid, '9b89f6fe-32fc-4cf8-9512-d7bf935e2a40'::uuid, 2, 2998::numeric, 'CANCELLED'::"BookingStatus", '2026-12-12 12:30:19.721'::timestamp, '2026-12-12 12:30:20.358'::timestamp, '2026-12-12 12:30:19.721'::timestamp, '2026-12-12 12:30:20.361'::timestamp),
    ('30892129-68cb-4022-9448-b01362f022c8'::uuid, '2e5a83e1-7a04-4b30-b574-af4802084fff'::uuid, '9b89f6fe-32fc-4cf8-9512-d7bf935e2a40'::uuid, 2, 2998::numeric, 'CANCELLED'::"BookingStatus", '2026-12-12 12:31:17.537'::timestamp, '2026-12-12 12:31:18.176'::timestamp, '2026-12-12 12:31:17.537'::timestamp, '2026-12-12 12:31:18.178'::timestamp),
    ('4fc7e284-0da1-444d-af47-495d31239c5c'::uuid, '2e5a83e1-7a04-4b30-b574-af4802084fff'::uuid, '9b89f6fe-32fc-4cf8-9512-d7bf935e2a40'::uuid, 2, 2998::numeric, 'CANCELLED'::"BookingStatus", '2026-12-12 13:17:05.087'::timestamp, '2026-12-12 13:17:05.872'::timestamp, '2026-12-12 13:17:05.087'::timestamp, '2026-12-12 13:17:05.875'::timestamp),
    ('e84cfeb0-7078-47bb-a0e5-24edf274ff4b'::uuid, '2e5a83e1-7a04-4b30-b574-af4802084fff'::uuid, '9b89f6fe-32fc-4cf8-9512-d7bf935e2a40'::uuid, 2, 2998::numeric, 'CANCELLED'::"BookingStatus", '2026-12-12 13:24:11.001'::timestamp, '2026-12-12 13:24:11.625'::timestamp, '2026-12-12 13:24:11.001'::timestamp, '2026-12-12 13:24:11.627'::timestamp),
    ('b951a11f-f550-4b2f-a8e3-dcae9903b4b3'::uuid, 'a7ada55e-1a46-46e0-8ca2-a7451afba2e8'::uuid, 'ce51ce35-df73-48e4-a717-44ce51f411ec'::uuid, 2, 1798::numeric, 'CONFIRMED'::"BookingStatus", '2026-12-12 13:28:43.955'::timestamp, NULL, '2026-12-12 13:28:43.955'::timestamp, '2026-12-12 13:28:43.955'::timestamp),
    ('e9a9c528-d4fd-4d29-a093-f247eb454308'::uuid, 'a7ada55e-1a46-46e0-8ca2-a7451afba2e8'::uuid, 'ce51ce35-df73-48e4-a717-44ce51f411ec'::uuid, 1, 899::numeric, 'CANCELLED'::"BookingStatus", '2026-12-12 13:28:52.025'::timestamp, '2026-12-12 13:30:36.126'::timestamp, '2026-12-12 13:28:52.025'::timestamp, '2026-12-12 13:30:36.131'::timestamp),
    ('82328904-06c4-4a47-b972-4009ca41bce8'::uuid, 'a7ada55e-1a46-46e0-8ca2-a7451afba2e8'::uuid, '9b89f6fe-32fc-4cf8-9512-d7bf935e2a40'::uuid, 1, 1499::numeric, 'CONFIRMED'::"BookingStatus", '2026-12-12 13:30:52.184'::timestamp, NULL, '2026-12-12 13:30:52.184'::timestamp, '2026-12-12 13:30:52.184'::timestamp),
    ('eba9119a-ce1c-4558-aabb-9e8b8afb6d04'::uuid, 'a5b6640c-f621-4738-9326-cdd9a0c2eb6d'::uuid, 'ce51ce35-df73-48e4-a717-44ce51f411ec'::uuid, 3, 2697::numeric, 'CANCELLED'::"BookingStatus", '2026-12-12 14:00:27.898'::timestamp, '2026-12-12 14:00:44.14'::timestamp, '2026-12-12 14:00:27.898'::timestamp, '2026-12-12 14:00:44.153'::timestamp),
    ('c83d7770-7bd9-42fb-a73b-dfc72456f819'::uuid, 'a5b6640c-f621-4738-9326-cdd9a0c2eb6d'::uuid, '9f8eb476-7d3b-4623-8f4b-1bbeee37605e'::uuid, 1, 1999::numeric, 'CONFIRMED'::"BookingStatus", '2026-12-12 14:00:54.288'::timestamp, NULL, '2026-12-12 14:00:54.288'::timestamp, '2026-12-12 14:00:54.288'::timestamp),
    ('ea5a6af5-87e9-4cd9-849a-4990c714891d'::uuid, '99107e7f-a57d-4d23-a3f0-627c6053a773'::uuid, 'ce51ce35-df73-48e4-a717-44ce51f411ec'::uuid, 1, 899::numeric, 'CONFIRMED'::"BookingStatus", '2026-12-12 14:20:13.492'::timestamp, NULL, '2026-12-12 14:20:13.492'::timestamp, '2026-12-12 14:20:13.492'::timestamp);

DO $$
DECLARE missing_users integer;
DECLARE missing_events integer;
BEGIN
    SELECT COUNT(*) INTO missing_users
    FROM vybe_src_bookings b
    JOIN vybe_src_users su ON su.local_id = b.local_user_id
    LEFT JOIN public.users pu ON LOWER(pu.email) = LOWER(su.email)
    WHERE pu.id IS NULL;

    SELECT COUNT(*) INTO missing_events
    FROM vybe_src_bookings b
    JOIN vybe_src_events se ON se.local_id = b.local_event_id
    LEFT JOIN public.events pe ON pe."eventCode" = se.event_code
    WHERE pe.id IS NULL;

    IF missing_users > 0 OR missing_events > 0 THEN
        RAISE EXCEPTION 'Import stopped safely: % booking(s) have no matching production user; % booking(s) have no matching production event. Import users/events first.',
            missing_users, missing_events;
    END IF;
END $$;

WITH resolved AS (
    SELECT
        b.id,
        pu.id AS "userId",
        pe.id AS "eventId",
        b.tickets,
        b.total_price AS "totalPrice",
        b.status,
        b.booked_at AS "bookedAt",
        b.cancelled_at AS "cancelledAt",
        b.created_at AS "createdAt",
        b.updated_at AS "updatedAt"
    FROM vybe_src_bookings b
    JOIN vybe_src_users su ON su.local_id = b.local_user_id
    JOIN public.users pu ON LOWER(pu.email) = LOWER(su.email)
    JOIN vybe_src_events se ON se.local_id = b.local_event_id
    JOIN public.events pe ON pe."eventCode" = se.event_code
)
INSERT INTO public.bookings
    (id, "userId", "eventId", tickets, "totalPrice", status, "bookedAt", "cancelledAt", "createdAt", "updatedAt")
SELECT id, "userId", "eventId", tickets, "totalPrice", status, "bookedAt", "cancelledAt", "createdAt", "updatedAt"
FROM resolved
ON CONFLICT (id) DO NOTHING;

COMMIT;

SELECT COUNT(*) AS production_booking_count FROM public.bookings;
SELECT status, COUNT(*) AS booking_count
FROM public.bookings
GROUP BY status
ORDER BY status;
