import { writeFileSync } from "node:fs";
import { buildOpenApi } from "../src/openapi";

writeFileSync(new URL("../openapi.json", import.meta.url), JSON.stringify(buildOpenApi(), null, 2) + "\n");
console.log("wrote packages/shared/openapi.json");
