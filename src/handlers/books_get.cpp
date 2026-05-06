#include "books_get.hpp"

#include <chrono>
#include <string>

#include <userver/components/component_context.hpp>
#include <userver/formats/common/type.hpp>
#include <userver/formats/json.hpp>
#include <userver/formats/json/value_builder.hpp>
#include <userver/server/handlers/http_handler_base.hpp>
#include <userver/server/http/http_status.hpp>

#include "../performance/simple_performance.hpp"
#include "../storage/library_storage_component.hpp"

namespace library {

namespace {

constexpr int kBooksLimitPerMinute = 100;

userver::formats::json::Value MakeBookJson(const Book& book) {
  userver::formats::json::ValueBuilder builder;
  builder["id"] = book.id;
  builder["title"] = book.title;
  builder["author"] = book.author;
  builder["total_copies"] = book.total_copies;
  builder["available_copies"] = book.available_copies;
  return builder.ExtractValue();
}

void SetRateLimitHeaders(
    const userver::server::http::HttpRequest& request,
    const performance::RateLimitResult& result
) {
  request.GetHttpResponse().SetHeader(
      std::string{"X-RateLimit-Limit"},
      std::to_string(result.limit)
  );

  request.GetHttpResponse().SetHeader(
      std::string{"X-RateLimit-Remaining"},
      std::to_string(result.remaining)
  );

  request.GetHttpResponse().SetHeader(
      std::string{"X-RateLimit-Reset"},
      std::to_string(result.reset_epoch_seconds)
  );
}

}  // namespace

BooksGetHandler::BooksGetHandler(
    const userver::components::ComponentConfig& config,
    const userver::components::ComponentContext& component_context
)
    : HttpHandlerBase(config, component_context),
      storage_(
          component_context.FindComponent<LibraryStorageComponent>().GetStorage()
      ) {}

std::string BooksGetHandler::HandleRequestThrow(
    const userver::server::http::HttpRequest& request,
    userver::server::request::RequestContext&
) const {
  request.GetHttpResponse().SetContentType("application/json");

  const auto limit_result = performance::GetRateLimiter().Check(
      "GET:/books",
      kBooksLimitPerMinute,
      std::chrono::minutes{1}
  );

  SetRateLimitHeaders(request, limit_result);

  if (!limit_result.allowed) {
    request.GetHttpResponse().SetHeader(std::string{"Retry-After"}, std::string{"60"});

    request.GetHttpResponse().SetStatus(
        userver::server::http::HttpStatus::kTooManyRequests
    );

    return R"({"error":"too many requests"})";
  }

  const auto title = request.GetArg("title");
  const auto author = request.GetArg("author");

  const bool has_title = !title.empty();
  const bool has_author = !author.empty();

  if (has_title == has_author) {
    request.GetHttpResponse().SetStatus(
        userver::server::http::HttpStatus::kBadRequest
    );
    return R"({"error":"use exactly one query parameter: title or author"})";
  }

  const std::string cache_key =
      has_title ? "books:title:" + title : "books:author:" + author;

  if (const auto cached = performance::GetCache().Get(cache_key)) {
    request.GetHttpResponse().SetHeader(std::string{"X-Cache"}, std::string{"HIT"});
    request.GetHttpResponse().SetStatus(userver::server::http::HttpStatus::kOk);
    return *cached;
  }

  request.GetHttpResponse().SetHeader(std::string{"X-Cache"}, std::string{"MISS"});

  const auto books =
      has_title ? storage_.FindBooksByTitle(title)
                : storage_.FindBooksByAuthor(author);

  userver::formats::json::ValueBuilder response(
      userver::formats::common::Type::kArray
  );

  for (const auto& book : books) {
    response.PushBack(MakeBookJson(book));
  }

  const auto response_body =
      userver::formats::json::ToString(response.ExtractValue());

  performance::GetCache().Set(
      cache_key,
      response_body,
      std::chrono::seconds{120}
  );

  request.GetHttpResponse().SetStatus(userver::server::http::HttpStatus::kOk);
  return response_body;
}

}  // namespace library
