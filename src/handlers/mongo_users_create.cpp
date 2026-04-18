#include "mongo_users_create.hpp"

#include <chrono>
#include <regex>
#include <stdexcept>
#include <string>

#include <userver/formats/bson.hpp>
#include <userver/formats/json.hpp>
#include <userver/formats/json/value_builder.hpp>
#include <userver/server/http/http_request.hpp>
#include <userver/server/http/http_status.hpp>
#include <userver/server/request/request_context.hpp>
#include <userver/storages/mongo/component.hpp>

namespace library {
namespace {

bool IsValidLogin(const std::string& login) {
  static const std::regex pattern("^[a-z0-9._-]+$");
  return std::regex_match(login, pattern);
}

}  // namespace

MongoUsersCreateHandler::MongoUsersCreateHandler(
    const userver::components::ComponentConfig& config,
    const userver::components::ComponentContext& component_context)
    : HttpHandlerBase(config, component_context),
      pool_(component_context.FindComponent<userver::components::Mongo>("mongo-db").GetPool()) {}

std::string MongoUsersCreateHandler::HandleRequestThrow(
    const userver::server::http::HttpRequest& request,
    userver::server::request::RequestContext&) const {
  request.GetHttpResponse().SetContentType("application/json");

  userver::formats::json::Value body;
  try {
    body = userver::formats::json::FromString(request.RequestBody());
  } catch (const std::exception&) {
    request.GetHttpResponse().SetStatus(userver::server::http::HttpStatus::kBadRequest);
    return R"({"error":"invalid json"})";
  }

  try {
    if (!body.HasMember("login") || !body.HasMember("password") ||
        !body.HasMember("first_name") || !body.HasMember("last_name")) {
      request.GetHttpResponse().SetStatus(userver::server::http::HttpStatus::kBadRequest);
      return R"({"error":"missing required fields"})";
    }

    const auto login = body["login"].As<std::string>();
    const auto password = body["password"].As<std::string>();
    const auto first_name = body["first_name"].As<std::string>();
    const auto last_name = body["last_name"].As<std::string>();

    if (login.empty() || password.empty() || first_name.empty() || last_name.empty()) {
      request.GetHttpResponse().SetStatus(userver::server::http::HttpStatus::kBadRequest);
      return R"({"error":"fields must not be empty"})";
    }

    if (!IsValidLogin(login)) {
      request.GetHttpResponse().SetStatus(userver::server::http::HttpStatus::kBadRequest);
      return R"({"error":"login must contain only a-z, 0-9, ., _, -"})";
    }

    if (password.size() < 6) {
      request.GetHttpResponse().SetStatus(userver::server::http::HttpStatus::kBadRequest);
      return R"({"error":"password must be at least 6 characters"})";
    }

    std::string status = "active";
    if (body.HasMember("status")) {
      status = body["status"].As<std::string>();
    }
    if (status != "active" && status != "blocked") {
      request.GetHttpResponse().SetStatus(userver::server::http::HttpStatus::kBadRequest);
      return R"({"error":"status must be active or blocked"})";
    }

    std::string email = login + "@example.com";
    if (body.HasMember("email")) {
      email = body["email"].As<std::string>();
    }

    std::string phone = "+79990000000";
    if (body.HasMember("phone")) {
      phone = body["phone"].As<std::string>();
    }

    using userver::formats::bson::MakeDoc;

    auto users = pool_->GetCollection("users");

    if (users.FindOne(MakeDoc("login", login))) {
      request.GetHttpResponse().SetStatus(userver::server::http::HttpStatus::kConflict);
      return R"({"error":"user with this login already exists in mongo"})";
    }

    users.InsertOne(MakeDoc(
        "login", login,
        "password", password,
        "first_name", first_name,
        "last_name", last_name,
        "created_at", std::chrono::system_clock::now(),
        "status", status,
        "profile", MakeDoc(
            "email", email,
            "phone", phone
        )
    ));

    userver::formats::json::ValueBuilder response;
    response["login"] = login;
    response["first_name"] = first_name;
    response["last_name"] = last_name;
    response["status"] = status;
    response["profile"]["email"] = email;
    response["profile"]["phone"] = phone;
    response["source"] = "mongo";

    request.GetHttpResponse().SetStatus(userver::server::http::HttpStatus::kCreated);
    return userver::formats::json::ToString(response.ExtractValue());
  } catch (const std::exception&) {
    request.GetHttpResponse().SetStatus(userver::server::http::HttpStatus::kInternalServerError);
    return R"({"error":"failed to create mongo user"})";
  }
}

}  // namespace library
