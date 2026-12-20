import type { Metadata } from "next";
import ControlClient from "./control-client";

export const metadata: Metadata = { title: "Control room — PranRekha" };

export default function ControlPage() {
  return <ControlClient />;
}
