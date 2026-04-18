#include "library_storage.hpp"

#include <userver/storages/postgres/exceptions.hpp>

namespace library {

namespace {

using userver::storages::postgres::ClusterHostType;
namespace pg = userver::storages::postgres;

constexpr auto kInsertUser = R"sql(
    INSERT INTO users (login, password, first_name, last_name)
    VALUES ($1, $2, $3, $4)
    RETURNING id, login, password, first_name, last_name
)sql";

constexpr auto kSelectUserById = R"sql(
    SELECT id, login, password, first_name, last_name
    FROM users
    WHERE id = $1
)sql";

constexpr auto kSelectUserByLogin = R"sql(
    SELECT id, login, password, first_name, last_name
    FROM users
    WHERE login = $1
)sql";

constexpr auto kFindUsersByMask = R"sql(
    SELECT id, login, password, first_name, last_name
    FROM users
    WHERE lower(first_name) LIKE '%' || lower($1) || '%'
       OR lower(last_name) LIKE '%' || lower($1) || '%'
    ORDER BY id
)sql";

constexpr auto kInsertBook = R"sql(
    INSERT INTO books (title, author, total_copies, available_copies)
    VALUES ($1, $2, $3, $3)
    RETURNING id, title, author, total_copies, available_copies
)sql";

constexpr auto kSelectBookById = R"sql(
    SELECT id, title, author, total_copies, available_copies
    FROM books
    WHERE id = $1
)sql";

constexpr auto kFindBooksByTitle = R"sql(
    SELECT id, title, author, total_copies, available_copies
    FROM books
    WHERE lower(title) LIKE '%' || lower($1) || '%'
    ORDER BY id
)sql";

constexpr auto kFindBooksByAuthor = R"sql(
    SELECT id, title, author, total_copies, available_copies
    FROM books
    WHERE lower(author) LIKE '%' || lower($1) || '%'
    ORDER BY id
)sql";

constexpr auto kHasActiveLoan = R"sql(
    SELECT 1
    FROM loans
    WHERE user_id = $1
      AND book_id = $2
      AND returned = FALSE
    LIMIT 1
)sql";

constexpr auto kSelectLoanById = R"sql(
    SELECT id, user_id, book_id, returned
    FROM loans
    WHERE id = $1
)sql";

constexpr auto kCreateLoan = R"sql(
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
    SELECT id, user_id, book_id, returned
    FROM inserted_loan
)sql";

constexpr auto kSelectLoansByUserId = R"sql(
    SELECT id, user_id, book_id, returned
    FROM loans
    WHERE user_id = $1
      AND returned = FALSE
    ORDER BY id
)sql";

constexpr auto kReturnLoan = R"sql(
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
          AND b.available_copies < b.total_copies
        RETURNING b.id
    )
    SELECT id, user_id, book_id, returned
    FROM updated_loan
)sql";

std::string MakeToken(int user_id, int token_id) {
  return "token-" + std::to_string(user_id) + "-" + std::to_string(token_id);
}

User ParseUser(const pg::Row& row) {
  User user;
  user.id = row["id"].As<int>();
  user.login = row["login"].As<std::string>();
  user.password = row["password"].As<std::string>();
  user.first_name = row["first_name"].As<std::string>();
  user.last_name = row["last_name"].As<std::string>();
  return user;
}

Book ParseBook(const pg::Row& row) {
  Book book;
  book.id = row["id"].As<int>();
  book.title = row["title"].As<std::string>();
  book.author = row["author"].As<std::string>();
  book.total_copies = row["total_copies"].As<int>();
  book.available_copies = row["available_copies"].As<int>();
  return book;
}

Loan ParseLoan(const pg::Row& row) {
  Loan loan;
  loan.id = row["id"].As<int>();
  loan.user_id = row["user_id"].As<int>();
  loan.book_id = row["book_id"].As<int>();
  loan.returned = row["returned"].As<bool>();
  return loan;
}

}  // namespace

LibraryStorage::LibraryStorage(pg::ClusterPtr pg_cluster)
    : pg_cluster_(std::move(pg_cluster)) {}

std::optional<User> LibraryStorage::CreateUser(const std::string& login,
                                               const std::string& password,
                                               const std::string& first_name,
                                               const std::string& last_name) {
  try {
    const auto res = pg_cluster_->Execute(ClusterHostType::kMaster, kInsertUser,
                                          login, password, first_name,
                                          last_name);
    if (res.IsEmpty()) {
      return std::nullopt;
    }
    return ParseUser(res[0]);
  } catch (const pg::UniqueViolation&) {
    return std::nullopt;
  }
}

std::optional<User> LibraryStorage::GetUserById(int user_id) const {
  const auto res =
      pg_cluster_->Execute(ClusterHostType::kSlave, kSelectUserById, user_id);
  if (res.IsEmpty()) {
    return std::nullopt;
  }
  return ParseUser(res[0]);
}

std::optional<User> LibraryStorage::GetUserByLogin(
    const std::string& login) const {
  const auto res =
      pg_cluster_->Execute(ClusterHostType::kSlave, kSelectUserByLogin, login);
  if (res.IsEmpty()) {
    return std::nullopt;
  }
  return ParseUser(res[0]);
}

std::vector<User> LibraryStorage::FindUsersByNameMask(
    const std::string& name_mask) const {
  const auto res =
      pg_cluster_->Execute(ClusterHostType::kSlave, kFindUsersByMask, name_mask);

  std::vector<User> result;
  result.reserve(res.Size());
  for (const auto& row : res) {
    result.push_back(ParseUser(row));
  }
  return result;
}

std::optional<std::string> LibraryStorage::Login(const std::string& login,
                                                 const std::string& password) {
  const auto user = GetUserByLogin(login);
  if (!user || user->password != password) {
    return std::nullopt;
  }

  std::lock_guard<std::mutex> lock(token_mutex_);
  const std::string token = MakeToken(user->id, next_token_id_++);
  tokens_[token] = user->id;
  return token;
}

bool LibraryStorage::IsTokenValid(const std::string& token) const {
  std::lock_guard<std::mutex> lock(token_mutex_);
  return tokens_.find(token) != tokens_.end();
}

std::optional<Book> LibraryStorage::CreateBook(const std::string& title,
                                               const std::string& author,
                                               int total_copies) {
  try {
    const auto res = pg_cluster_->Execute(ClusterHostType::kMaster, kInsertBook,
                                          title, author, total_copies);
    if (res.IsEmpty()) {
      return std::nullopt;
    }
    return ParseBook(res[0]);
  } catch (const pg::UniqueViolation&) {
    return std::nullopt;
  }
}

std::optional<Book> LibraryStorage::GetBookById(int book_id) const {
  const auto res =
      pg_cluster_->Execute(ClusterHostType::kSlave, kSelectBookById, book_id);
  if (res.IsEmpty()) {
    return std::nullopt;
  }
  return ParseBook(res[0]);
}

std::vector<Book> LibraryStorage::FindBooksByTitle(
    const std::string& title) const {
  const auto res =
      pg_cluster_->Execute(ClusterHostType::kSlave, kFindBooksByTitle, title);

  std::vector<Book> result;
  result.reserve(res.Size());
  for (const auto& row : res) {
    result.push_back(ParseBook(row));
  }
  return result;
}

std::vector<Book> LibraryStorage::FindBooksByAuthor(
    const std::string& author) const {
  const auto res =
      pg_cluster_->Execute(ClusterHostType::kSlave, kFindBooksByAuthor, author);

  std::vector<Book> result;
  result.reserve(res.Size());
  for (const auto& row : res) {
    result.push_back(ParseBook(row));
  }
  return result;
}

bool LibraryStorage::HasActiveLoan(int user_id, int book_id) const {
  const auto res = pg_cluster_->Execute(ClusterHostType::kSlave, kHasActiveLoan,
                                        user_id, book_id);
  return !res.IsEmpty();
}

std::optional<Loan> LibraryStorage::GetLoanById(int loan_id) const {
  const auto res =
      pg_cluster_->Execute(ClusterHostType::kSlave, kSelectLoanById, loan_id);
  if (res.IsEmpty()) {
    return std::nullopt;
  }
  return ParseLoan(res[0]);
}

std::optional<Loan> LibraryStorage::CreateLoan(int user_id, int book_id) {
  auto transaction =
      pg_cluster_->Begin("library_create_loan", ClusterHostType::kMaster, {});

  try {
    const auto res = transaction.Execute(kCreateLoan, user_id, book_id);
    if (res.IsEmpty()) {
      transaction.Rollback();
      return std::nullopt;
    }

    const auto loan = ParseLoan(res[0]);
    transaction.Commit();
    return loan;
  } catch (const pg::UniqueViolation&) {
    transaction.Rollback();
    return std::nullopt;
  } catch (const pg::ForeignKeyViolation&) {
    transaction.Rollback();
    return std::nullopt;
  }
}

std::vector<Loan> LibraryStorage::GetLoansByUserId(int user_id) const {
  const auto res =
      pg_cluster_->Execute(ClusterHostType::kSlave, kSelectLoansByUserId, user_id);

  std::vector<Loan> result;
  result.reserve(res.Size());
  for (const auto& row : res) {
    result.push_back(ParseLoan(row));
  }
  return result;
}

std::optional<Loan> LibraryStorage::ReturnLoan(int loan_id) {
  auto transaction =
      pg_cluster_->Begin("library_return_loan", ClusterHostType::kMaster, {});

  const auto res = transaction.Execute(kReturnLoan, loan_id);
  if (res.IsEmpty()) {
    transaction.Rollback();
    return std::nullopt;
  }

  const auto loan = ParseLoan(res[0]);
  transaction.Commit();
  return loan;
}

}  // namespace library
