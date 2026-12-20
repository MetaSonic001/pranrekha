import { Platform } from "react-native";

/**
 * On a phone, localhost is the phone itself: set EXPO_PUBLIC_API_URL / EXPO_PUBLIC_WEB_URL to the laptop's LAN IP
 * (e.g. http://192.168.1.20:4000). In `expo start --web` (used for the demo video) localhost works.
 */
const host = Platform.OS === "web" && typeof window !== "undefined" ? window.location.hostname : "localhost";
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? `http://${host}:4000`;
export const WEB_URL = process.env.EXPO_PUBLIC_WEB_URL ?? `http://${host}:3000`;
export const SMS_NUMBER = process.env.EXPO_PUBLIC_SMS_GATEWAY ?? "+919000000112"; // SIM gateway number (demo)
export const COUNTDOWN_S = 15;
export const RIDER = { id: "u-ravi", name: "Ravi Kumar", phone: "+91 98XXXXXX21" };
// Demo crash point: NH-59 between Gangapur and Bhanjanagar (Ganjam, Odisha)
export const DEMO_POINT = { lat: 19.865, lng: 84.612, accuracy_m: 12 };

export const C = {
  brand: "#FF6B35",
  brandDark: "#E2531F",
  teal: "#14B8A6",
  ink: "#0F172A",
  ink2: "#334155",
  mute: "#64748B",
  line: "#E2E8F0",
  soft: "#F8FAFC",
  night: "#0B1220",
  p1: "#D55E00",
  p2: "#E69F00",
  ok: "#009E73",
  warn: "#CC79A7",
};
