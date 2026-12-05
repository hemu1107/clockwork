import { NextResponse } from "next/server";

export const ok = (data: unknown) => NextResponse.json(data);
export const fail = (message: string, status = 500) => NextResponse.json({ error: message }, { status });

export async function handle(fn: () => Promise<unknown>) {
  try {
    return ok(await fn());
  } catch (e) {
    console.error(e);
    return fail(e instanceof Error ? e.message : "Unexpected error");
  }
}
