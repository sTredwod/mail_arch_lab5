db = db.getSiblingDB('library_mongo_db');

const tempUserId = ObjectId("664444444444444444444441");
const tempBookId = ObjectId("665555555555555555555551");
const tempLoanId = ObjectId("666666666666666666666661");

print("========================================");
print("MongoDB queries for lab4, variant 15");
print("========================================");

/*
  Предварительная очистка временных документов,
  чтобы скрипт можно было запускать много раз.
*/
db.loans.deleteOne({ _id: tempLoanId });
db.books.deleteOne({ _id: tempBookId });
db.users.deleteOne({ _id: tempUserId });

print("\n1. CREATE: создание нового пользователя");
const createUserResult = db.users.insertOne({
  _id: tempUserId,
  login: "mongo.test.user",
  password: "hashed_password_temp",
  first_name: "Тест",
  last_name: "Пользователь",
  created_at: new Date(),
  status: "active",
  profile: {
    email: "mongo.test.user@example.com",
    phone: "+79995554433"
  }
});
printjson(createUserResult);

print("\n2. READ: поиск пользователя по логину через $eq");
const findUserByLogin = db.users.findOne({
  login: { $eq: "mongo.test.user" }
});
printjson(findUserByLogin);

print("\n3. READ: поиск пользователя по маске имени и фамилии через $or и regex");
const findUsersByMask = db.users.find({
  $or: [
    { first_name: { $regex: "ив", $options: "i" } },
    { last_name: { $regex: "ов", $options: "i" } }
  ]
}).toArray();
printjson(findUsersByMask);

print("\n4. CREATE: добавление новой книги");
const createBookResult = db.books.insertOne({
  _id: tempBookId,
  title: "MongoDB для библиотечного сервиса",
  author: "Илья Губенков",
  total_copies: 3,
  available_copies: 3,
  tags: ["mongodb", "database", "education"],
  meta: {
    language: "ru",
    publisher: "MAI Press"
  },
  created_at: new Date()
});
printjson(createBookResult);

print("\n5. READ: поиск книги по названию через $eq");
const findBookByTitle = db.books.findOne({
  title: { $eq: "MongoDB для библиотечного сервиса" }
});
printjson(findBookByTitle);

print("\n6. READ: поиск книг по автору через $or и $in");
const findBooksByAuthor = db.books.find({
  $or: [
    { author: { $eq: "Лев Толстой" } },
    { author: { $in: ["Федор Достоевский", "Илья Губенков"] } }
  ]
}).toArray();
printjson(findBooksByAuthor);

print("\n7. READ: пример сложного поиска книг через $and, $gt, $lt, $ne");
const complexBookSearch = db.books.find({
  $and: [
    { available_copies: { $gt: 0 } },
    { total_copies: { $lt: 10 } },
    { author: { $ne: "Неизвестный автор" } }
  ]
}).toArray();
printjson(complexBookSearch);

print("\n8. UPDATE: добавление тега книге через $addToSet");
const addTagResult = db.books.updateOne(
  { _id: tempBookId },
  { $addToSet: { tags: "library" } }
);
printjson(addTagResult);

print("\n9. CREATE: создание выдачи книги пользователю");
const bookForLoan = db.books.findOne({
  _id: tempBookId,
  available_copies: { $gt: 0 }
});

if (bookForLoan) {
  const userForLoan = db.users.findOne({ _id: tempUserId });

  const createLoanResult = db.loans.insertOne({
    _id: tempLoanId,
    user_id: userForLoan._id,
    book_id: bookForLoan._id,
    returned: false,
    issued_at: new Date(),
    returned_at: null,
    user_snapshot: {
      login: userForLoan.login,
      first_name: userForLoan.first_name,
      last_name: userForLoan.last_name
    },
    book_snapshot: {
      title: bookForLoan.title,
      author: bookForLoan.author
    },
    events: [
      {
        type: "issued",
        at: new Date()
      }
    ]
  });

  printjson(createLoanResult);

  const decrementCopiesResult = db.books.updateOne(
    { _id: bookForLoan._id, available_copies: { $gt: 0 } },
    { $inc: { available_copies: -1 } }
  );
  print("\nУменьшение количества доступных экземпляров:");
  printjson(decrementCopiesResult);
} else {
  print("Книга недоступна для выдачи");
}

print("\n10. READ: получение списка активных выдач пользователя");
const activeLoansByUser = db.loans.find({
  user_id: tempUserId,
  returned: false
}).toArray();
printjson(activeLoansByUser);

print("\n11. READ: получение списка выданных книг пользователя через aggregation pipeline");
const issuedBooksPipeline = db.loans.aggregate([
  {
    $match: {
      user_id: tempUserId
    }
  },
  {
    $lookup: {
      from: "books",
      localField: "book_id",
      foreignField: "_id",
      as: "book_info"
    }
  },
  {
    $unwind: "$book_info"
  },
  {
    $project: {
      _id: 1,
      returned: 1,
      issued_at: 1,
      returned_at: 1,
      "book_title": "$book_info.title",
      "book_author": "$book_info.author",
      "book_available_copies": "$book_info.available_copies"
    }
  },
  {
    $sort: { issued_at: -1 }
  }
]).toArray();
printjson(issuedBooksPipeline);

print("\n12. UPDATE: возврат книги пользователем");
const returnTime = new Date();

const returnLoanResult = db.loans.updateOne(
  {
    _id: tempLoanId,
    returned: false
  },
  {
    $set: {
      returned: true,
      returned_at: returnTime
    },
    $push: {
      events: {
        type: "returned",
        at: returnTime
      }
    }
  }
);
printjson(returnLoanResult);

const incrementCopiesResult = db.books.updateOne(
  { _id: tempBookId },
  { $inc: { available_copies: 1 } }
);
print("\nУвеличение количества доступных экземпляров:");
printjson(incrementCopiesResult);

print("\n13. READ: проверка возвращённой выдачи через $and");
const returnedLoanCheck = db.loans.findOne({
  $and: [
    { _id: tempLoanId },
    { returned: true }
  ]
});
printjson(returnedLoanCheck);

print("\n14. READ: пример выборки по событиям выдач через $in");
const loansWithSpecificEvents = db.loans.find({
  "events.type": { $in: ["issued", "returned"] }
}).limit(5).toArray();
printjson(loansWithSpecificEvents);

print("\n15. DELETE: удаление тестовой выдачи");
const deleteLoanResult = db.loans.deleteOne({
  _id: tempLoanId
});
printjson(deleteLoanResult);

print("\n16. DELETE: удаление тестовой книги");
const deleteBookResult = db.books.deleteOne({
  _id: tempBookId
});
printjson(deleteBookResult);

print("\n17. DELETE: удаление тестового пользователя");
const deleteUserResult = db.users.deleteOne({
  _id: tempUserId
});
printjson(deleteUserResult);

print("\n18. Финальная проверка количества документов");
print("users=" + db.users.countDocuments());
print("books=" + db.books.countDocuments());
print("loans=" + db.loans.countDocuments());
