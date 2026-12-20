import type { Metadata } from "next";
import PlanningClient from "./planning-client";

export const metadata: Metadata = { title: "Readiness planning — PranRekha" };

export default function PlanningPage() {
  return <PlanningClient />;
}
