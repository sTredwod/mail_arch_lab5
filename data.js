db = db.getSiblingDB('library_mongo_db');

db.users.drop();
db.books.drop();
db.loans.drop();

const userIds = {
  u1: ObjectId("661111111111111111111111"),
  u2: ObjectId("661111111111111111111112"),
  u3: ObjectId("661111111111111111111113"),
  u4: ObjectId("661111111111111111111114"),
  u5: ObjectId("661111111111111111111115"),
  u6: ObjectId("661111111111111111111116"),
  u7: ObjectId("661111111111111111111117"),
  u8: ObjectId("661111111111111111111118"),
  u9: ObjectId("661111111111111111111119"),
  u10: ObjectId("66111111111111111111111a")
};

const bookIds = {
  b1: ObjectId("662222222222222222222221"),
  b2: ObjectId("662222222222222222222222"),
  b3: ObjectId("662222222222222222222223"),
  b4: ObjectId("662222222222222222222224"),
  b5: ObjectId("662222222222222222222225"),
  b6: ObjectId("662222222222222222222226"),
  b7: ObjectId("662222222222222222222227"),
  b8: ObjectId("662222222222222222222228"),
  b9: ObjectId("662222222222222222222229"),
  b10: ObjectId("66222222222222222222222a")
};

const loanIds = {
  l1: ObjectId("663333333333333333333331"),
  l2: ObjectId("663333333333333333333332"),
  l3: ObjectId("663333333333333333333333"),
  l4: ObjectId("663333333333333333333334"),
  l5: ObjectId("663333333333333333333335"),
  l6: ObjectId("663333333333333333333336"),
  l7: ObjectId("663333333333333333333337"),
  l8: ObjectId("663333333333333333333338"),
  l9: ObjectId("663333333333333333333339"),
  l10: ObjectId("66333333333333333333333a")
};

db.createCollection("users");
db.createCollection("books");
db.createCollection("loans");

db.users.insertMany([
  {
    _id: userIds.u1,
    login: "ivan.petrov",
    password: "hashed_password_01",
    first_name: "Иван",
    last_name: "Петров",
    created_at: ISODate("2026-04-01T09:00:00Z"),
    status: "active",
    profile: {
      email: "ivan.petrov@example.com",
      phone: "+79990000001"
    }
  },
  {
    _id: userIds.u2,
    login: "anna.smirnova",
    password: "hashed_password_02",
    first_name: "Анна",
    last_name: "Смирнова",
    created_at: ISODate("2026-04-02T09:10:00Z"),
    status: "active",
    profile: {
      email: "anna.smirnova@example.com",
      phone: "+79990000002"
    }
  },
  {
    _id: userIds.u3,
    login: "pavel.ivanov",
    password: "hashed_password_03",
    first_name: "Павел",
    last_name: "Иванов",
    created_at: ISODate("2026-04-03T09:20:00Z"),
    status: "active",
    profile: {
      email: "pavel.ivanov@example.com",
      phone: "+79990000003"
    }
  },
  {
    _id: userIds.u4,
    login: "elena.sokolova",
    password: "hashed_password_04",
    first_name: "Елена",
    last_name: "Соколова",
    created_at: ISODate("2026-04-04T09:30:00Z"),
    status: "active",
    profile: {
      email: "elena.sokolova@example.com",
      phone: "+79990000004"
    }
  },
  {
    _id: userIds.u5,
    login: "dmitry.kozin",
    password: "hashed_password_05",
    first_name: "Дмитрий",
    last_name: "Козин",
    created_at: ISODate("2026-04-05T09:40:00Z"),
    status: "active",
    profile: {
      email: "dmitry.kozin@example.com",
      phone: "+79990000005"
    }
  },
  {
    _id: userIds.u6,
    login: "olga.morozova",
    password: "hashed_password_06",
    first_name: "Ольга",
    last_name: "Морозова",
    created_at: ISODate("2026-04-06T09:50:00Z"),
    status: "active",
    profile: {
      email: "olga.morozova@example.com",
      phone: "+79990000006"
    }
  },
  {
    _id: userIds.u7,
    login: "sergey.volkov",
    password: "hashed_password_07",
    first_name: "Сергей",
    last_name: "Волков",
    created_at: ISODate("2026-04-07T10:00:00Z"),
    status: "active",
    profile: {
      email: "sergey.volkov@example.com",
      phone: "+79990000007"
    }
  },
  {
    _id: userIds.u8,
    login: "maria.fedorova",
    password: "hashed_password_08",
    first_name: "Мария",
    last_name: "Федорова",
    created_at: ISODate("2026-04-08T10:10:00Z"),
    status: "active",
    profile: {
      email: "maria.fedorova@example.com",
      phone: "+79990000008"
    }
  },
  {
    _id: userIds.u9,
    login: "nikita.orlov",
    password: "hashed_password_09",
    first_name: "Никита",
    last_name: "Орлов",
    created_at: ISODate("2026-04-09T10:20:00Z"),
    status: "blocked",
    profile: {
      email: "nikita.orlov@example.com",
      phone: "+79990000009"
    }
  },
  {
    _id: userIds.u10,
    login: "irina.popova",
    password: "hashed_password_10",
    first_name: "Ирина",
    last_name: "Попова",
    created_at: ISODate("2026-04-10T10:30:00Z"),
    status: "active",
    profile: {
      email: "irina.popova@example.com",
      phone: "+79990000010"
    }
  }
]);

db.books.insertMany([
  {
    _id: bookIds.b1,
    title: "Война и мир",
    author: "Лев Толстой",
    total_copies: 5,
    available_copies: 4,
    tags: ["роман", "классика", "русская литература"],
    meta: {
      language: "ru",
      publisher: "Эксмо"
    },
    created_at: ISODate("2026-04-01T11:00:00Z")
  },
  {
    _id: bookIds.b2,
    title: "Преступление и наказание",
    author: "Федор Достоевский",
    total_copies: 4,
    available_copies: 3,
    tags: ["роман", "классика", "психология"],
    meta: {
      language: "ru",
      publisher: "АСТ"
    },
    created_at: ISODate("2026-04-02T11:00:00Z")
  },
  {
    _id: bookIds.b3,
    title: "Мастер и Маргарита",
    author: "Михаил Булгаков",
    total_copies: 6,
    available_copies: 5,
    tags: ["роман", "мистика", "классика"],
    meta: {
      language: "ru",
      publisher: "Азбука"
    },
    created_at: ISODate("2026-04-03T11:00:00Z")
  },
  {
    _id: bookIds.b4,
    title: "1984",
    author: "Джордж Оруэлл",
    total_copies: 5,
    available_copies: 4,
    tags: ["антиутопия", "политика", "роман"],
    meta: {
      language: "ru",
      publisher: "Эксмо"
    },
    created_at: ISODate("2026-04-04T11:00:00Z")
  },
  {
    _id: bookIds.b5,
    title: "Улисс",
    author: "Джеймс Джойс",
    total_copies: 3,
    available_copies: 2,
    tags: ["роман", "модернизм"],
    meta: {
      language: "ru",
      publisher: "Corpus"
    },
    created_at: ISODate("2026-04-05T11:00:00Z")
  },
  {
    _id: bookIds.b6,
    title: "Три товарища",
    author: "Эрих Мария Ремарк",
    total_copies: 7,
    available_copies: 6,
    tags: ["роман", "зарубежная литература"],
    meta: {
      language: "ru",
      publisher: "АСТ"
    },
    created_at: ISODate("2026-04-06T11:00:00Z")
  },
  {
    _id: bookIds.b7,
    title: "Гарри Поттер и философский камень",
    author: "Дж. К. Роулинг",
    total_copies: 8,
    available_copies: 7,
    tags: ["фэнтези", "приключения", "детская литература"],
    meta: {
      language: "ru",
      publisher: "Росмэн"
    },
    created_at: ISODate("2026-04-07T11:00:00Z")
  },
  {
    _id: bookIds.b8,
    title: "Анна Каренина",
    author: "Лев Толстой",
    total_copies: 4,
    available_copies: 3,
    tags: ["роман", "классика"],
    meta: {
      language: "ru",
      publisher: "Эксмо"
    },
    created_at: ISODate("2026-04-08T11:00:00Z")
  },
  {
    _id: bookIds.b9,
    title: "Идиот",
    author: "Федор Достоевский",
    total_copies: 5,
    available_copies: 4,
    tags: ["роман", "классика", "русская литература"],
    meta: {
      language: "ru",
      publisher: "АСТ"
    },
    created_at: ISODate("2026-04-09T11:00:00Z")
  },
  {
    _id: bookIds.b10,
    title: "Над пропастью во ржи",
    author: "Джером Сэлинджер",
    total_copies: 6,
    available_copies: 5,
    tags: ["роман", "зарубежная литература"],
    meta: {
      language: "ru",
      publisher: "Азбука"
    },
    created_at: ISODate("2026-04-10T11:00:00Z")
  }
]);

db.loans.insertMany([
  {
    _id: loanIds.l1,
    user_id: userIds.u1,
    book_id: bookIds.b1,
    returned: false,
    issued_at: ISODate("2026-04-11T12:00:00Z"),
    returned_at: null,
    user_snapshot: {
      login: "ivan.petrov",
      first_name: "Иван",
      last_name: "Петров"
    },
    book_snapshot: {
      title: "Война и мир",
      author: "Лев Толстой"
    },
    events: [
      {
        type: "issued",
        at: ISODate("2026-04-11T12:00:00Z")
      }
    ]
  },
  {
    _id: loanIds.l2,
    user_id: userIds.u2,
    book_id: bookIds.b2,
    returned: false,
    issued_at: ISODate("2026-04-11T13:00:00Z"),
    returned_at: null,
    user_snapshot: {
      login: "anna.smirnova",
      first_name: "Анна",
      last_name: "Смирнова"
    },
    book_snapshot: {
      title: "Преступление и наказание",
      author: "Федор Достоевский"
    },
    events: [
      {
        type: "issued",
        at: ISODate("2026-04-11T13:00:00Z")
      }
    ]
  },
  {
    _id: loanIds.l3,
    user_id: userIds.u3,
    book_id: bookIds.b3,
    returned: true,
    issued_at: ISODate("2026-04-11T14:00:00Z"),
    returned_at: ISODate("2026-04-15T16:00:00Z"),
    user_snapshot: {
      login: "pavel.ivanov",
      first_name: "Павел",
      last_name: "Иванов"
    },
    book_snapshot: {
      title: "Мастер и Маргарита",
      author: "Михаил Булгаков"
    },
    events: [
      {
        type: "issued",
        at: ISODate("2026-04-11T14:00:00Z")
      },
      {
        type: "returned",
        at: ISODate("2026-04-15T16:00:00Z")
      }
    ]
  },
  {
    _id: loanIds.l4,
    user_id: userIds.u4,
    book_id: bookIds.b4,
    returned: false,
    issued_at: ISODate("2026-04-12T10:00:00Z"),
    returned_at: null,
    user_snapshot: {
      login: "elena.sokolova",
      first_name: "Елена",
      last_name: "Соколова"
    },
    book_snapshot: {
      title: "1984",
      author: "Джордж Оруэлл"
    },
    events: [
      {
        type: "issued",
        at: ISODate("2026-04-12T10:00:00Z")
      }
    ]
  },
  {
    _id: loanIds.l5,
    user_id: userIds.u5,
    book_id: bookIds.b5,
    returned: false,
    issued_at: ISODate("2026-04-12T11:00:00Z"),
    returned_at: null,
    user_snapshot: {
      login: "dmitry.kozin",
      first_name: "Дмитрий",
      last_name: "Козин"
    },
    book_snapshot: {
      title: "Улисс",
      author: "Джеймс Джойс"
    },
    events: [
      {
        type: "issued",
        at: ISODate("2026-04-12T11:00:00Z")
      }
    ]
  },
  {
    _id: loanIds.l6,
    user_id: userIds.u6,
    book_id: bookIds.b6,
    returned: true,
    issued_at: ISODate("2026-04-12T12:00:00Z"),
    returned_at: ISODate("2026-04-16T09:30:00Z"),
    user_snapshot: {
      login: "olga.morozova",
      first_name: "Ольга",
      last_name: "Морозова"
    },
    book_snapshot: {
      title: "Три товарища",
      author: "Эрих Мария Ремарк"
    },
    events: [
      {
        type: "issued",
        at: ISODate("2026-04-12T12:00:00Z")
      },
      {
        type: "returned",
        at: ISODate("2026-04-16T09:30:00Z")
      }
    ]
  },
  {
    _id: loanIds.l7,
    user_id: userIds.u7,
    book_id: bookIds.b7,
    returned: false,
    issued_at: ISODate("2026-04-13T08:45:00Z"),
    returned_at: null,
    user_snapshot: {
      login: "sergey.volkov",
      first_name: "Сергей",
      last_name: "Волков"
    },
    book_snapshot: {
      title: "Гарри Поттер и философский камень",
      author: "Дж. К. Роулинг"
    },
    events: [
      {
        type: "issued",
        at: ISODate("2026-04-13T08:45:00Z")
      }
    ]
  },
  {
    _id: loanIds.l8,
    user_id: userIds.u8,
    book_id: bookIds.b8,
    returned: false,
    issued_at: ISODate("2026-04-13T09:15:00Z"),
    returned_at: null,
    user_snapshot: {
      login: "maria.fedorova",
      first_name: "Мария",
      last_name: "Федорова"
    },
    book_snapshot: {
      title: "Анна Каренина",
      author: "Лев Толстой"
    },
    events: [
      {
        type: "issued",
        at: ISODate("2026-04-13T09:15:00Z")
      }
    ]
  },
  {
    _id: loanIds.l9,
    user_id: userIds.u9,
    book_id: bookIds.b9,
    returned: true,
    issued_at: ISODate("2026-04-13T10:20:00Z"),
    returned_at: ISODate("2026-04-17T10:00:00Z"),
    user_snapshot: {
      login: "nikita.orlov",
      first_name: "Никита",
      last_name: "Орлов"
    },
    book_snapshot: {
      title: "Идиот",
      author: "Федор Достоевский"
    },
    events: [
      {
        type: "issued",
        at: ISODate("2026-04-13T10:20:00Z")
      },
      {
        type: "returned",
        at: ISODate("2026-04-17T10:00:00Z")
      }
    ]
  },
  {
    _id: loanIds.l10,
    user_id: userIds.u10,
    book_id: bookIds.b10,
    returned: false,
    issued_at: ISODate("2026-04-13T11:00:00Z"),
    returned_at: null,
    user_snapshot: {
      login: "irina.popova",
      first_name: "Ирина",
      last_name: "Попова"
    },
    book_snapshot: {
      title: "Над пропастью во ржи",
      author: "Джером Сэлинджер"
    },
    events: [
      {
        type: "issued",
        at: ISODate("2026-04-13T11:00:00Z")
      }
    ]
  }
]);

print("Users count: " + db.users.countDocuments());
print("Books count: " + db.books.countDocuments());
print("Loans count: " + db.loans.countDocuments());
