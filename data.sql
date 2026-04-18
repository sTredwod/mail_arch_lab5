BEGIN;

INSERT INTO users (login, password, first_name, last_name) VALUES
    ('ivan.petrov', 'pass123', 'Ivan', 'Petrov'),
    ('anna.smirnova', 'pass123', 'Anna', 'Smirnova'),
    ('elena.ivanova', 'pass123', 'Elena', 'Ivanova'),
    ('dmitry.sokolov', 'pass123', 'Dmitry', 'Sokolov'),
    ('maria.kuznetsova', 'pass123', 'Maria', 'Kuznetsova'),
    ('pavel.popov', 'pass123', 'Pavel', 'Popov'),
    ('olga.lebedeva', 'pass123', 'Olga', 'Lebedeva'),
    ('sergey.kozlov', 'pass123', 'Sergey', 'Kozlov'),
    ('natalia.novikova', 'pass123', 'Natalia', 'Novikova'),
    ('alexey.morozov', 'pass123', 'Alexey', 'Morozov');

INSERT INTO books (title, author, total_copies, available_copies) VALUES
    ('Clean Code', 'Robert C. Martin', 5, 4),
    ('Design Patterns', 'Erich Gamma', 3, 2),
    ('Refactoring', 'Martin Fowler', 4, 4),
    ('The Pragmatic Programmer', 'David Thomas', 6, 5),
    ('Domain-Driven Design', 'Eric Evans', 2, 1),
    ('Introduction to Algorithms', 'Thomas H. Cormen', 7, 6),
    ('Code Complete', 'Steve McConnell', 5, 5),
    ('Patterns of Enterprise Application Architecture', 'Martin Fowler', 3, 2),
    ('Head First Design Patterns', 'Eric Freeman', 4, 3),
    ('Effective Modern C++', 'Scott Meyers', 6, 5);

INSERT INTO loans (user_id, book_id, returned) VALUES
    (
        (SELECT id FROM users WHERE login = 'ivan.petrov'),
        (SELECT id FROM books WHERE title = 'Clean Code' AND author = 'Robert C. Martin'),
        FALSE
    ),
    (
        (SELECT id FROM users WHERE login = 'anna.smirnova'),
        (SELECT id FROM books WHERE title = 'Design Patterns' AND author = 'Erich Gamma'),
        FALSE
    ),
    (
        (SELECT id FROM users WHERE login = 'elena.ivanova'),
        (SELECT id FROM books WHERE title = 'Refactoring' AND author = 'Martin Fowler'),
        TRUE
    ),
    (
        (SELECT id FROM users WHERE login = 'dmitry.sokolov'),
        (SELECT id FROM books WHERE title = 'The Pragmatic Programmer' AND author = 'David Thomas'),
        FALSE
    ),
    (
        (SELECT id FROM users WHERE login = 'maria.kuznetsova'),
        (SELECT id FROM books WHERE title = 'Domain-Driven Design' AND author = 'Eric Evans'),
        FALSE
    ),
    (
        (SELECT id FROM users WHERE login = 'pavel.popov'),
        (SELECT id FROM books WHERE title = 'Introduction to Algorithms' AND author = 'Thomas H. Cormen'),
        FALSE
    ),
    (
        (SELECT id FROM users WHERE login = 'olga.lebedeva'),
        (SELECT id FROM books WHERE title = 'Code Complete' AND author = 'Steve McConnell'),
        TRUE
    ),
    (
        (SELECT id FROM users WHERE login = 'sergey.kozlov'),
        (SELECT id FROM books WHERE title = 'Patterns of Enterprise Application Architecture' AND author = 'Martin Fowler'),
        FALSE
    ),
    (
        (SELECT id FROM users WHERE login = 'natalia.novikova'),
        (SELECT id FROM books WHERE title = 'Head First Design Patterns' AND author = 'Eric Freeman'),
        FALSE
    ),
    (
        (SELECT id FROM users WHERE login = 'alexey.morozov'),
        (SELECT id FROM books WHERE title = 'Effective Modern C++' AND author = 'Scott Meyers'),
        FALSE
    );

COMMIT;
