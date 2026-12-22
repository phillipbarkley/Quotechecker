import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SRC_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src");

export async function resolve(specifier, context, nextResolve) {
  let target = specifier;
  if (specifier.startsWith("@/")) {
    target = pathToFileURL(path.join(SRC_DIR, specifier.slice(2))).href;
  }
  try {
    return await nextResolve(target, context);
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "ERR_MODULE_NOT_FOUND" &&
      (target.startsWith(".") || target.startsWith("file://")) &&
      !target.endsWith(".ts") &&
      !target.endsWith(".js") &&
      !target.endsWith(".mjs") &&
      !target.endsWith(".json")
    ) {
      return nextResolve(`${target}.ts`, context);
    }
    throw error;
  }
}

export async function load(url, context, nextLoad) {
  if (url.endsWith(".json")) {
    return nextLoad(url, { ...context, importAttributes: { ...context.importAttributes, type: "json" } });
  }
  return nextLoad(url, context);
}
