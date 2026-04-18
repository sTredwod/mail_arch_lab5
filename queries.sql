-- Вариант 15. Выполнил Губенков Илья. Система управления библиотекой
-- queries.sql
-- SQL-запросы для основных операций API


-- 1. Создание нового пользователя
-- Параметры:
--   $1 = логин
--   $2 = пароль
--   $3 = имя
--   $4 = фамилия
INSERT INTO users (login, password, first_name, last_name)
VALUES ($1, $2, $3, $4)
RETURNING id, login, first_name, last_name;


-- 2. Поиск пользователя по логину
-- Параметры:
--   $1 = login
SELECT id, login, first_name, last_name
FROM users
WHERE login = $1;


-- 3. Поиск пользователя по маске имени и фамилии
-- Параметры:
--   $1 = mask
SELECT id, login, first_name, last_name
FROM users
WHERE lower(first_name) LIKE '%' || lower($1) || '%'
   OR lower(last_name) LIKE '%' || lower($1) || '%'
ORDER BY id;


-- 4. Добавление книги в библиотеку
-- Параметры:
--   $1 = title
--   $2 = author
--   $3 = total_copies
INSERT INTO books (title, author, total_copies, available_copies)
VALUES ($1, $2, $3, $3)
RETURNING id, title, author, total_copies, available_copies;


-- 5. Поиск книги по названию
-- Параметры:
--   $1 = title_mask
SELECT id, title, author, total_copies, available_copies
FROM books
WHERE lower(title) LIKE '%' || lower($1) || '%'
ORDER BY id;


-- 6. Поиск книги по автору
-- Параметры:
--   $1 = author_mask
SELECT id, title, author, total_copies, available_copies
FROM books
WHERE lower(author) LIKE '%' || lower($1) || '%'
ORDER BY id;


-- 7. Создание выдачи книги пользователю
-- Параметры:
--   $1 = user_id
--   $2 = book_id
-- Логика:
-- уменьшить available_copies только если книга доступна
-- создать запись в loans
-- Выполнять в транзакции
WITH updated_book AS (
    UPDATE books
    SET available_copies = available_copies - 1
    WHERE id = $2
      AND available_copies > 0
    RETURNING id
),
inserted_loan AS (
    INSERT INTO loans (user_id, book_id, returned)
    SELECT $1, $2, FALSE
    FROM updated_book
    RETURNING id, user_id, book_id, returned
)
SELECT *
FROM inserted_loan;


-- 8. Получение списка выданных книг пользователя
-- Параметры:
--   $1 = user_id
SELECT
    l.id AS loan_id,
    l.user_id,
    b.id AS book_id,
    b.title,
    b.author,
    l.returned
FROM loans l
JOIN books b ON b.id = l.book_id
WHERE l.user_id = $1
  AND l.returned = FALSE
ORDER BY l.id;


-- 9. Возврат книги
-- Параметры:
--   $1 = loan_id
-- Логика:
-- пометить выдачу как возвращённую
-- увеличить available_copies у соответствующей книги
-- Выполнять в транзакции
WITH updated_loan AS (
    UPDATE loans
    SET returned = TRUE
    WHERE id = $1
      AND returned = FALSE
    RETURNING id, user_id, book_id, returned
),
updated_book AS (
    UPDATE books b
    SET available_copies = available_copies + 1
    FROM updated_loan ul
    WHERE b.id = ul.book_id
    RETURNING b.id, b.title, b.author, b.total_copies, b.available_copies
)
SELECT
    ul.id AS loan_id,
    ul.user_id,
    ul.book_id,
    ul.returned,
    ub.title,
    ub.author,
    ub.available_copies
FROM updated_loan ul
JOIN updated_book ub ON ub.id = ul.book_id;


-- Дополнительно для интеграции с лабораторной 2, поиск пользователя для логина

SELECT id, login, password, first_name, last_name
FROM users
WHERE login = $1;
