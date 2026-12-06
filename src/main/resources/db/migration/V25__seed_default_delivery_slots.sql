-- V25: Standart yetkazib berish vaqt oynalarini (agar bazada yo'q bo'lsa) qo'shish
INSERT INTO delivery_slots (start_time, end_time, capacity, is_active, is_deleted, created_at, updated_at)
SELECT v.start_time, v.end_time, v.capacity, TRUE, FALSE, NOW(), NOW()
FROM (
    VALUES
        (TIME '09:00:00', TIME '11:00:00', 15),
        (TIME '11:00:00', TIME '13:00:00', 15),
        (TIME '13:00:00', TIME '15:00:00', 15),
        (TIME '15:00:00', TIME '17:00:00', 15),
        (TIME '17:00:00', TIME '19:00:00', 15),
        (TIME '19:00:00', TIME '21:00:00', 15),
        (TIME '21:00:00', TIME '23:00:00', 10)
) AS v(start_time, end_time, capacity)
WHERE NOT EXISTS (
    SELECT 1 FROM delivery_slots WHERE is_deleted = FALSE
);
