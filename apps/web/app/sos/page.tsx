import type { Metadata } from "next";
import SosClient from "./sos-client";

export const metadata: Metadata = { title: "SOS — PranRekha" };

export default function SosPage() {
  return <SosClient />;
}
