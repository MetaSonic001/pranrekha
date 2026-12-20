import type { Metadata } from "next";
import HospitalClient from "./hospital-client";

export const metadata: Metadata = { title: "Hospital portal — PranRekha" };

export default function HospitalPage() {
  return <HospitalClient />;
}
