# Оптимизация SQL-запросов

В рамках лабораторной работы была спроектирована реляционная база данных PostgreSQL для варианта 15 «Система управления библиотекой». В схеме используются три основные таблицы: `users`, `books` и `loans`. Таблица `users` хранит данные пользователей, таблица `books` содержит информацию о книгах и количестве доступных экземпляров, а таблица `loans` отвечает за выдачи книг пользователям.

При проектировании базы были добавлены ограничения целостности и индексы для тех операций, которые чаще всего используются в API: поиск пользователя по логину, поиск пользователей по имени и фамилии, поиск книг по названию и автору, а также получение активных выдач пользователя.

## Созданные индексы

Для поля `login` в таблице `users` отдельный индекс вручную не создавался, так как ограничение уникальности уже автоматически формирует индекс:

```sql
UNIQUE (login)
```

Этот индекс нужен для того, чтобы логины не дублировались, а также чтобы ускорить поиск пользователя по логину при регистрации и авторизации.

Для таблицы `loans` были созданы индексы по внешним ключам:

```sql
CREATE INDEX idx_loans_user_id ON loans(user_id);
CREATE INDEX idx_loans_book_id ON loans(book_id);
```

Индекс `idx_loans_user_id` ускоряет выборку выдач конкретного пользователя. Индекс `idx_loans_book_id` полезен в тех случаях, когда нужно искать или анализировать выдачи по конкретной книге.

Отдельно был создан частичный уникальный индекс для активных выдач:

```sql
CREATE UNIQUE INDEX idx_loans_user_book_active_unique
    ON loans(user_id, book_id)
    WHERE returned = FALSE;
```

Этот индекс решает сразу две задачи. Во-первых, он не позволяет одному пользователю одновременно иметь две активные выдачи одной и той же книги. Во-вторых, он ускоряет выборку активных выдач, потому что индекс строится только по тем строкам, где книга ещё не возвращена.

Для поиска по маске были добавлены trigram-индексы:

```sql
CREATE INDEX idx_users_first_name_trgm
    ON users USING GIN (lower(first_name) gin_trgm_ops);

CREATE INDEX idx_users_last_name_trgm
    ON users USING GIN (lower(last_name) gin_trgm_ops);

CREATE INDEX idx_books_title_trgm
    ON books USING GIN (lower(title) gin_trgm_ops);

CREATE INDEX idx_books_author_trgm
    ON books USING GIN (lower(author) gin_trgm_ops);
```

Эти индексы предназначены для ускорения запросов вида `LIKE '%...%'`. Они особенно полезны для поиска пользователей по части имени или фамилии, а также для поиска книг по части названия или фамилии автора.

## Анализ планов выполнения запросов

Ниже приведены планы выполнения для нескольких типовых запросов.

### Поиск пользователя по маске имени или фамилии

Использовался запрос:

```sql
SELECT id, login, first_name, last_name
FROM users
WHERE lower(first_name) LIKE '%an%'
   OR lower(last_name) LIKE '%an%'
ORDER BY id;
```

План выполнения:

```text
Sort  (cost=11.69..11.75 rows=22 width=658) (actual time=0.042..0.042 rows=3 loops=1)
  Sort Key: id
  Sort Method: quicksort  Memory: 25kB
  ->  Seq Scan on users  (cost=0.00..11.20 rows=22 width=658) (actual time=0.009..0.015 rows=3 loops=1)
        Filter: ((lower((first_name)::text) ~~ '%an%'::text) OR (lower((last_name)::text) ~~ '%an%'::text))
        Rows Removed by Filter: 7
Planning Time: 0.809 ms
Execution Time: 0.084 ms
```

В данном случае PostgreSQL выбрал `Seq Scan`, то есть последовательное чтение таблицы. Это связано с тем, что в тестовой таблице всего 10 записей. Для такого маленького объёма данных полный проход по таблице оказывается дешевле, чем обращение к trigram-индексу. С ростом количества строк этот индекс будет становиться полезнее.

### Поиск книги по названию

Использовался запрос:

```sql
SELECT id, title, author, total_copies, available_copies
FROM books
WHERE lower(title) LIKE '%code%'
ORDER BY id;
```

План выполнения:

```text
Sort  (cost=11.06..11.07 rows=1 width=1044) (actual time=0.028..0.029 rows=2 loops=1)
  Sort Key: id
  Sort Method: quicksort  Memory: 25kB
  ->  Seq Scan on books  (cost=0.00..11.05 rows=1 width=1044) (actual time=0.007..0.011 rows=2 loops=1)
        Filter: (lower((title)::text) ~~ '%code%'::text)
        Rows Removed by Filter: 8
Planning Time: 0.842 ms
Execution Time: 0.060 ms
```

Здесь ситуация аналогичная. Планировщик снова выбрал `Seq Scan`, потому что таблица маленькая. Индекс `idx_books_title_trgm` не бесполезен, просто на текущем тестовом наборе данных его использование не даёт выигрыша. При большем количестве книг он будет более востребован.

### Получение списка активных выдач пользователя

Использовался запрос:

```sql
SELECT
    l.id AS loan_id,
    l.user_id,
    b.id AS book_id,
    b.title,
    b.author,
    l.returned
FROM loans l
JOIN books b ON b.id = l.book_id
WHERE l.user_id = 1
  AND l.returned = FALSE
ORDER BY l.id;
```

План выполнения:

```text
Sort  (cost=23.76..23.77 rows=5 width=1045) (actual time=0.085..0.087 rows=1 loops=1)
  Sort Key: l.id
  Sort Method: quicksort  Memory: 25kB
  ->  Hash Join  (cost=12.72..23.70 rows=5 width=1045) (actual time=0.059..0.061 rows=1 loops=1)
        Hash Cond: (b.id = l.book_id)
        ->  Seq Scan on books b  (cost=0.00..10.70 rows=70 width=1036) (actual time=0.004..0.005 rows=10 loops=1)
        ->  Hash  (cost=12.66..12.66 rows=5 width=13) (actual time=0.040..0.040 rows=1 loops=1)
              Buckets: 1024  Batches: 1  Memory Usage: 9kB
              ->  Bitmap Heap Scan on loans l  (cost=4.18..12.66 rows=5 width=13) (actual time=0.027..0.028 rows=1 loops=1)
                    Recheck Cond: ((user_id = 1) AND (NOT returned))
                    Heap Blocks: exact=1
                    ->  Bitmap Index Scan on idx_loans_user_book_active_unique  (cost=0.00..4.18 rows=5 width=0) (actual time=0.022..0.022 rows=2 loops=1)
                          Index Cond: (user_id = 1)
Planning Time: 0.736 ms
Execution Time: 0.149 ms
```

В этом запросе индекс уже реально используется. PostgreSQL применил `Bitmap Index Scan` по индексу `idx_loans_user_book_active_unique`, а затем выполнил соединение с таблицей `books`. Это показывает, что индекс для активных выдач выбран удачно и действительно помогает при выполнении одного из ключевых запросов системы.

## Вывод по оптимизации

На небольшом наборе данных не все индексы начинают использоваться сразу. Это нормально, потому что оптимизатор PostgreSQL выбирает тот план, который дешевле именно в текущих условиях. Если таблица состоит всего из 10 строк, последовательное сканирование может быть быстрее индексного доступа.

Тем не менее оптимизация выполнена обоснованно. В схеме добавлены индексы по внешним ключам, индексы для поиска по маске и частичный индекс для активных выдач. Уже на текущем объёме данных видно, что индекс по активным выдачам реально используется планировщиком. Остальные индексы нужны для дальнейшего роста таблиц и рассчитаны на более realistic объём данных, при котором стоимость полного прохода по таблице станет выше.

Таким образом, структура базы данных подготовлена не только для корректной работы приложения, но и для последующего масштабирования. Индексы выбраны в соответствии с теми запросами, которые используются в API библиотечной системы.
