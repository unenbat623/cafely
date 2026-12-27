/** Prints the D1 migration for the schema in src/lib/db.ts. */
import { SCHEMA } from "../src/lib/db";
console.log(SCHEMA.map((sql) => `${sql.replace(/;\s*$/, "")};`).join("\n"));
