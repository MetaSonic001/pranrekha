import postgres from "postgres";
import { env } from "../env";

export const sql = postgres(env.DATABASE_URL, {
  max: 10,
  onnotice: () => {},
  transform: { undefined: null },
});

export type Sql = typeof sql;
