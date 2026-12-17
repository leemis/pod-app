import type { Instrumentation } from "next";
import { getConfig } from "./lib/config";
import { log } from "./lib/log";

// Loads the settings at server start, so a server missing a required one will not start.
export function register(): void {
  getConfig();
}

// Logs uncaught request errors: the route and an error code, never the message (it may hold input).
export const onRequestError: Instrumentation.onRequestError = (_error, _request, context) => {
  log.error("request_failed", { route: context.routePath, code: "internal" });
};
