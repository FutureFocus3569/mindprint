"use client";

import { useEffect } from "react";

let counted = "";

/** Counts today's visit once each time the app is opened. Nothing is stored on the device. */
export function VisitPing() {
  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    if (counted === today) return;
    counted = today;
    void fetch("/api/visit", { method: "POST", keepalive: true }).catch(() => {});
  }, []);
  return null;
}
