import snowflake, { type Binds } from "snowflake-sdk";

import { SERVER_ENV } from "@/lib/env.server";

export async function executeQuery<T>(sql: string, binds?: Binds): Promise<T>;

export async function executeQuery<T>(
  sql: string,
  binds: Binds | undefined,
  options: { single: true },
): Promise<T | null>;

export async function executeQuery<T>(
  sql: string,
  binds?: Binds,
  options?: { single?: boolean },
): Promise<T[] | T | null> {
  return new Promise((resolve, reject) => {
    const connection = snowflake.createConnection({
      account: SERVER_ENV.SNOWFLAKE_DATA_ACCOUNT,
      username: SERVER_ENV.SNOWFLAKE_DATA_USER,
      password: SERVER_ENV.SNOWFLAKE_DATA_PASSWORD,
      role: SERVER_ENV.SNOWFLAKE_DATA_ROLE,
      warehouse: SERVER_ENV.SNOWFLAKE_DATA_WAREHOUSE,
    });

    snowflake.configure({
      logLevel: "OFF",
      additionalLogToConsole: false,
    });

    connection.connect((err, conn) => {
      if (err) {
        reject(err);
        return;
      }

      conn.execute({
        sqlText: sql,
        binds,
        complete: (err, _stmt, rows) => {
          if (err) {
            reject(err);
          } else {
            if (options?.single) {
              resolve((rows?.[0] as T) ?? null);
            } else {
              resolve(rows as T);
            }
          }
          conn.destroy((err) => {
            if (err) console.error("Error destroying connection:", err);
          });
        },
      });
    });
  });
}
