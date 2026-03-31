import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("admin", "routes/admin.tsx"),
  route("decks/new", "routes/decks/new.tsx"),
  route("decks/search", "routes/decks/search.tsx"),
  route("decks/:deckId", "routes/decks/view.tsx"),
  route("healthcheck", "routes/healthcheck.tsx"),

  route("join", "routes/join.tsx"),
  route("login", "routes/login.tsx"),
  route("logout", "routes/logout.tsx"),
  route("/users/:name", "routes/users/view.tsx"),
] satisfies RouteConfig;
