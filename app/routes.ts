import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("join", "routes/join.tsx"),
  route("logout", "routes/logout.tsx"),
] satisfies RouteConfig;
