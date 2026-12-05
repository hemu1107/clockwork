"use client";
import { api, emitRefresh } from "./api";
import type { ScanResult } from "./types";

export const RUN_EVENT = "cw:run";
export type RunDetail = { promise: Promise<ScanResult>; context?: string };

/** Starts a scan and hands its promise to RunTheater, which shows progress; refreshes every view when done. */
export async function runAgent(context?: string) {
  const promise = api.scan();
  window.dispatchEvent(new CustomEvent<RunDetail>(RUN_EVENT, { detail: { promise, context } }));
  await promise;
  emitRefresh();
}
