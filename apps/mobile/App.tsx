import { CrashDetector, encodeRg1, flagsFromFields, syntheticLog, ulid, type IncidentFields, type Sample } from "@pranrekha/shared";
import * as Haptics from "expo-haptics";
import * as Location from "expo-location";
import { Accelerometer } from "expo-sensors";
import * as SMS from "expo-sms";
import * as Speech from "expo-speech";
import { StatusBar } from "expo-status-bar";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Animated, Linking, Platform, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import { cancelIncident, getIncident, queue, upsertIncident, type Claim, type IncidentView } from "./src/api";
import { C, COUNTDOWN_S, DEMO_POINT, RIDER, SMS_NUMBER, WEB_URL } from "./src/config";
import { t, type Lang } from "./src/i18n";

type Screen = "home" | "countdown" | "incident" | "sms" | "call";
type Loc = { lat: number; lng: number; accuracy_m?: number };

export default function App() {
  const [lang, setLang] = useState<Lang>("hi");
  const s = t(lang);
  const [screen, setScreen] = useState<Screen>("home");
  const [riding, setRiding] = useState(false);
  const [speed, setSpeed] = useState(0);
  const [g, setG] = useState(1);
  const [detState, setDetState] = useState("idle");
  const [loc, setLoc] = useState<Loc>(DEMO_POINT);
  const [incidentId, setIncidentId] = useState<string | null>(null);
  const [fields, setFields] = useState<IncidentFields>({});
  const [toast, setToast] = useState<string | null>(null);
  const [trigger, setTrigger] = useState<"app_auto" | "app_sos">("app_auto");
  const detector = useRef(new CrashDetector());
  const speedRef = useRef(0);
  const replayRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const flash = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(null), 3500);
  };

  // ---- crash pipeline
  const onDetectorEvents = useCallback(
    (evs: ReturnType<CrashDetector["push"]>) => {
      for (const e of evs) {
        if (e.type === "armed") setDetState("armed");
        if (e.type === "impact") setDetState(`impact ${e.peakG.toFixed(1)}g`);
        if (e.type === "impact_dismissed") setDetState(`dismissed: ${e.reason}`);
        if (e.type === "crash_suspected") {
          setDetState(`CRASH (${Math.round(e.confidence * 100)}%)`);
          setTrigger("app_auto");
          setFields({ caller_role: "victim", vehicle_type: "two_wheeler" });
          setScreen("countdown");
        }
      }
    },
    [],
  );

  // Live sensors (phone). On web/desktop sensors are usually absent → use replay.
  useEffect(() => {
    if (!riding) return;
    detector.current = new CrashDetector();
    const t0 = Date.now();
    let locSub: Location.LocationSubscription | null = null;
    Accelerometer.setUpdateInterval(20);
    const accSub = Accelerometer.addListener((a) => {
      const sample: Sample = { t: (Date.now() - t0) / 1000, ax: a.x, ay: a.y, az: a.z, speedKmh: speedRef.current };
      setG(Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z));
      onDetectorEvents(detector.current.push(sample));
    });
    (async () => {
      const p = await Location.requestForegroundPermissionsAsync().catch(() => null);
      if (p?.status !== "granted") return;
      locSub = await Location.watchPositionAsync({ accuracy: Location.Accuracy.BestForNavigation, timeInterval: 1000, distanceInterval: 0 }, (pos) => {
        const kmh = Math.max(0, (pos.coords.speed ?? 0) * 3.6);
        speedRef.current = kmh;
        setSpeed(kmh);
        setLoc({ lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy_m: pos.coords.accuracy ?? undefined });
      });
    })();
    return () => {
      accSub.remove();
      locSub?.remove();
    };
  }, [riding, onDetectorEvents]);

  /** Replays a synthetic recorded crash through the SAME detector (clearly labelled demo mode). */
  const replayCrash = () => {
    setRiding(false);
    setLoc(DEMO_POINT);
    const log = syntheticLog("crash", 50);
    const d = new CrashDetector();
    let i = 0;
    if (replayRef.current) clearInterval(replayRef.current);
    setDetState("replaying recorded ride…");
    replayRef.current = setInterval(() => {
      // 4× real time: 10 samples per 50 ms tick
      for (let k = 0; k < 10 && i < log.length; k++, i++) {
        const smp = log[i]!;
        setSpeed(smp.speedKmh ?? 0);
        setG(Math.sqrt(smp.ax ** 2 + smp.ay ** 2 + smp.az ** 2));
        const evs = d.push(smp);
        if (evs.length) onDetectorEvents(evs);
        if (evs.some((e) => e.type === "crash_suspected")) {
          clearInterval(replayRef.current!);
          return;
        }
      }
      if (i >= log.length) clearInterval(replayRef.current!);
    }, 50);
  };

  const manualSos = () => {
    setTrigger("app_sos");
    setFields({ caller_role: "victim" });
    void sendSos("app_sos", { caller_role: "victim" });
  };

  // ---- send SOS (online → API, offline → SMS with same ULID)
  const sendSos = async (channel: "app_auto" | "app_sos", f: IncidentFields) => {
    const id = incidentId ?? ulid();
    setIncidentId(id);
    const body: IncidentFields = { ...f, caller_name: RIDER.name, caller_phone: RIDER.phone, language: lang, location: { ...loc } };
    setFields(body);
    try {
      await upsertIncident(id, channel, body, RIDER.id);
      setScreen("incident");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch {
      queue(id, () => upsertIncident(id, channel, body, RIDER.id));
      setScreen("sms");
    }
  };

  const answer = (k: keyof IncidentFields, v: "yes" | "no" | "unknown") => {
    if (!incidentId) return;
    const next = { ...fields, [k]: v } as IncidentFields;
    setFields(next);
    upsertIncident(incidentId, trigger, { [k]: v } as IncidentFields, RIDER.id).catch(() => queue(incidentId, () => upsertIncident(incidentId, trigger, next, RIDER.id)));
  };

  const rg1 = incidentId
    ? encodeRg1({
        id: incidentId,
        lat: loc.lat,
        lng: loc.lng,
        victims: fields.victims ?? 1,
        flags: flagsFromFields(fields),
        hhmm: new Date().toTimeString().slice(0, 5).replace(":", ""),
        landmark: "NH59 Gangapur",
      })
    : "";

  return (
    <SafeAreaView style={[st.root, screen === "home" && riding && { backgroundColor: C.night }]}>
      <StatusBar style={screen === "home" && riding ? "light" : "dark"} />
      <Header lang={lang} onLang={() => setLang(lang === "hi" ? "en" : "hi")} dark={screen === "home" && riding} />
      {screen === "home" && (
        <Home s={s} riding={riding} speed={speed} g={g} det={detState} setRiding={setRiding} replay={replayCrash} sos={manualSos} />
      )}
      {screen === "countdown" && (
        <Countdown
          s={s}
          lang={lang}
          onCancel={() => {
            setScreen("home");
            setDetState("idle");
            flash(s.cancelled);
          }}
          onSend={() => void sendSos("app_auto", fields)}
        />
      )}
      {screen === "incident" && incidentId && (
        <Incident
          s={s}
          id={incidentId}
          fields={fields}
          answer={answer}
          onTalk={() => setScreen("call")}
          onSms={() => setScreen("sms")}
          onClose={async () => {
            await cancelIncident(incidentId, "Rider closed from app").catch(() => {});
            setIncidentId(null);
            setScreen("home");
          }}
        />
      )}
      {screen === "sms" && incidentId && <SmsScreen s={s} rg1={rg1} onBack={() => setScreen(incidentId ? "incident" : "home")} />}
      {screen === "call" && incidentId && <CallScreen s={s} url={`${WEB_URL}/sos?incident=${incidentId}&lang=${lang}&call=1&embed=1`} onBack={() => setScreen("incident")} />}
      {toast && (
        <View style={st.toast}>
          <Text style={st.toastText}>{toast}</Text>
        </View>
      )}
    </SafeAreaView>
  );
}

function Header({ lang, onLang, dark }: { lang: Lang; onLang: () => void; dark: boolean }) {
  return (
    <View style={st.header}>
      <View style={{ flexDirection: "row", alignItems: "baseline", gap: 6 }}>
        <Text style={[st.logo, dark && { color: "#fff" }]}>
          Pran<Text style={{ color: C.brand }}>Rekha</Text>
        </Text>
        <Text style={{ color: C.mute, fontSize: 13 }}>प्राणरेखा</Text>
      </View>
      <Pressable onPress={onLang} style={[st.chip, dark && { borderColor: "#334155" }]} accessibilityRole="button">
        <Text style={{ color: dark ? "#E2E8F0" : C.ink2, fontWeight: "600" }}>{t(lang).language}</Text>
      </Pressable>
    </View>
  );
}

function Home(p: {
  s: ReturnType<typeof t>;
  riding: boolean;
  speed: number;
  g: number;
  det: string;
  setRiding: (b: boolean) => void;
  replay: () => void;
  sos: () => void;
}) {
  const { s, riding } = p;
  const prog = useRef(new Animated.Value(0)).current;
  const [holding, setHolding] = useState(false);
  const taps = useRef<number[]>([]);
  const fg = riding ? "#E2E8F0" : C.ink;

  const pressIn = () => {
    setHolding(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    Animated.timing(prog, { toValue: 1, duration: 2000, useNativeDriver: false }).start(({ finished }) => {
      if (finished) {
        setHolding(false);
        prog.setValue(0);
        p.sos();
      }
    });
  };
  const pressOut = () => {
    setHolding(false);
    prog.stopAnimation();
    Animated.timing(prog, { toValue: 0, duration: 200, useNativeDriver: false }).start();
  };
  const tapAlt = () => {
    const now = Date.now();
    taps.current = [...taps.current.filter((x) => now - x < 2000), now];
    if (taps.current.length >= 3) {
      taps.current = [];
      p.sos();
    }
  };

  return (
    <ScrollView contentContainerStyle={st.pad}>
      <Text style={[st.sub, riding && { color: "#94A3B8" }]}>{s.tagline}</Text>

      <View style={[st.rideCard, riding && { backgroundColor: "#111A2E", borderColor: "#1E293B" }]}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <View style={[st.dot, { backgroundColor: riding ? C.teal : C.mute }]} />
          <Text style={{ color: fg, fontWeight: "700" }}>{riding ? s.riding : s.idle}</Text>
        </View>
        <View style={{ flexDirection: "row", marginTop: 14, gap: 12 }}>
          <Metric label={s.speed} value={`${p.speed.toFixed(0)}`} unit="km/h" dark={riding} />
          <Metric label={s.gforce} value={p.g.toFixed(1)} unit="g" dark={riding} />
        </View>
        <Text style={[st.mono, { color: riding ? "#94A3B8" : C.mute, marginTop: 10 }]}>detector: {p.det}</Text>
        <Pressable onPress={() => p.setRiding(!riding)} style={[st.btn, { backgroundColor: riding ? "#334155" : C.ink, marginTop: 14 }]}>
          <Text style={st.btnText}>{riding ? s.stopRide : s.startRide}</Text>
        </Pressable>
        <Pressable onPress={p.replay} style={[st.btnGhost, riding && { borderColor: "#334155" }]}>
          <Text style={{ color: riding ? "#E2E8F0" : C.ink2, fontWeight: "600" }}>▶ {s.replay}</Text>
        </Pressable>
      </View>

      <View style={{ alignItems: "center", marginTop: 26 }}>
        <Pressable onPressIn={pressIn} onPressOut={pressOut} accessibilityRole="button" accessibilityLabel={s.hold}>
          <View style={st.sosOuter}>
            <Animated.View
              style={[
                st.sosFill,
                { height: prog.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }) },
              ]}
            />
            <Text style={st.sosText}>SOS</Text>
            <Text style={st.sosHint}>{holding ? s.holding : s.hold}</Text>
          </View>
        </Pressable>
        <Pressable onPress={tapAlt} style={{ padding: 12 }}>
          <Text style={{ color: riding ? "#94A3B8" : C.mute, textDecorationLine: "underline" }}>{s.tapAlt}</Text>
        </Pressable>
      </View>
      <Text style={[st.simNote, riding && { color: "#64748B" }]}>{s.sim}</Text>
    </ScrollView>
  );
}

function Metric({ label, value, unit, dark }: { label: string; value: string; unit: string; dark: boolean }) {
  return (
    <View style={[st.metric, dark && { backgroundColor: "#0B1220", borderColor: "#1E293B" }]}>
      <Text style={{ color: C.mute, fontSize: 12, fontWeight: "600" }}>{label}</Text>
      <Text style={[st.metricVal, dark && { color: "#fff" }]}>
        {value} <Text style={{ fontSize: 14, color: C.mute }}>{unit}</Text>
      </Text>
    </View>
  );
}

function Countdown({ s, lang, onCancel, onSend }: { s: ReturnType<typeof t>; lang: Lang; onCancel: () => void; onSend: () => void }) {
  const [left, setLeft] = useState(COUNTDOWN_S);
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Speech.speak(s.crashQ, { language: lang === "hi" ? "hi-IN" : "en-IN" });
    Animated.loop(Animated.sequence([Animated.timing(pulse, { toValue: 1.08, duration: 500, useNativeDriver: true }), Animated.timing(pulse, { toValue: 1, duration: 500, useNativeDriver: true })])).start();
    const iv = setInterval(() => {
      setLeft((x) => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
        if (x <= 1) {
          clearInterval(iv);
          onSend();
          return 0;
        }
        return x - 1;
      });
    }, 1000);
    return () => {
      clearInterval(iv);
      Speech.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <View style={[st.pad, { flex: 1, backgroundColor: "#FFF4EE", alignItems: "center" }]}>
      <Text style={[st.h1, { textAlign: "center", marginTop: 18 }]}>{s.crashQ}</Text>
      <Text style={{ color: C.ink2, marginTop: 6 }}>{s.countdownHint}</Text>
      <Animated.View style={[st.ring, { transform: [{ scale: pulse }] }]}>
        <Text style={st.ringNum}>{left}</Text>
        <Text style={{ color: C.brandDark, fontWeight: "700" }}>sec</Text>
      </Animated.View>
      <Pressable onPress={onCancel} style={[st.bigBtn, { backgroundColor: C.ok }]}>
        <Text style={st.bigBtnText}>{s.imOk}</Text>
      </Pressable>
      <Pressable onPress={onSend} style={[st.bigBtn, { backgroundColor: C.p1 }]}>
        <Text style={st.bigBtnText}>{s.sendNow}</Text>
      </Pressable>
    </View>
  );
}

const CLAIM_ORDER: Claim[] = ["incident_logged", "operator_joined", "ambulance_assigned", "hospital_accepted", "ambulance_on_scene"];

function Incident(p: {
  s: ReturnType<typeof t>;
  id: string;
  fields: IncidentFields;
  answer: (k: keyof IncidentFields, v: "yes" | "no" | "unknown") => void;
  onTalk: () => void;
  onSms: () => void;
  onClose: () => void;
}) {
  const { s } = p;
  const [inc, setInc] = useState<IncidentView | null>(null);
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    let alive = true;
    const load = () =>
      getIncident(p.id)
        .then((x) => alive && (setInc(x), setOffline(false)))
        .catch(() => alive && setOffline(true));
    load();
    const iv = setInterval(load, 2500);
    return () => {
      alive = false;
      clearInterval(iv);
    };
  }, [p.id]);
  const label: Record<Claim, string> = {
    incident_logged: s.logged,
    operator_joined: s.operator,
    ambulance_assigned: s.ambAssigned,
    hospital_accepted: s.hospAccepted,
    ambulance_on_scene: s.ambOnScene,
  };
  const claims = inc?.claims ?? [];
  return (
    <ScrollView contentContainerStyle={st.pad}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Text style={st.h1}>{s.sent} ✓</Text>
        {inc?.priority && (
          <View style={[st.prio, { backgroundColor: inc.priority === "P1" ? C.p1 : inc.priority === "P2" ? C.p2 : "#56B4E9" }]}>
            <Text style={{ color: "#fff", fontWeight: "800" }}>{inc.priority === "P1" ? "◆" : inc.priority === "P2" ? "▲" : "●"} {inc.priority}</Text>
          </View>
        )}
      </View>
      <Text style={[st.mono, { color: C.mute, marginTop: 2 }]}>ID …{p.id.slice(-6)} · {inc?.location_label ?? "locating…"}</Text>
      {offline && <Text style={st.offline}>{s.offline}</Text>}

      <View style={st.firstAid}>
        <Text style={{ fontWeight: "800", color: "#7C2D12" }}>⚠ {s.firstAid}</Text>
      </View>

      <View style={st.card}>
        {CLAIM_ORDER.filter((c) => claims.includes(c)).map((c) => (
          <View key={c} style={st.claimRow}>
            <Text style={{ color: C.ok, fontSize: 18 }}>✔</Text>
            <Text style={{ color: C.ink, fontWeight: "600", flex: 1 }}>{label[c]}</Text>
          </View>
        ))}
        {!claims.includes("ambulance_assigned") && (
          <View style={st.claimRow}>
            <Text style={{ color: C.mute, fontSize: 18 }}>◌</Text>
            <Text style={{ color: C.ink2, flex: 1 }}>{s.arranging}</Text>
          </View>
        )}
      </View>

      <Pressable onPress={p.onTalk} style={[st.bigBtn, { backgroundColor: C.brand, alignSelf: "stretch" }]}>
        <Text style={st.bigBtnText}>🎙 {s.talk}</Text>
      </Pressable>

      <Text style={[st.h2, { marginTop: 18 }]}>{s.questions}</Text>
      {(
        [
          ["conscious", s.conscious],
          ["breathing", s.breathing],
          ["severe_bleeding", s.bleeding],
        ] as const
      ).map(([k, q]) => (
        <View key={k} style={st.qCard}>
          <Text style={{ fontWeight: "700", color: C.ink, fontSize: 16 }}>{q}</Text>
          <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
            {(["yes", "no", "unknown"] as const).map((v) => (
              <Pressable key={v} onPress={() => p.answer(k, v)} style={[st.ans, p.fields[k] === v && { backgroundColor: C.ink, borderColor: C.ink }]}>
                <Text style={{ fontWeight: "700", color: p.fields[k] === v ? "#fff" : C.ink }}>{v === "yes" ? s.yes : v === "no" ? s.no : s.unknown}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ))}

      <View style={{ flexDirection: "row", gap: 8, marginTop: 16 }}>
        <Pressable onPress={p.onSms} style={[st.btnGhost, { flex: 1, marginTop: 0 }]}>
          <Text style={{ fontWeight: "700", color: C.ink2 }}>✉ SMS</Text>
        </Pressable>
        <Pressable onPress={() => Linking.openURL("tel:112")} style={[st.btnGhost, { flex: 1, marginTop: 0, borderColor: C.p1 }]}>
          <Text style={{ fontWeight: "800", color: C.p1 }}>📞 {s.call112}</Text>
        </Pressable>
      </View>
      <Pressable onPress={p.onClose} style={{ padding: 14, alignItems: "center" }}>
        <Text style={{ color: C.mute, textDecorationLine: "underline" }}>{s.imOk}</Text>
      </Pressable>
    </ScrollView>
  );
}

function SmsScreen({ s, rg1, onBack }: { s: ReturnType<typeof t>; rg1: string; onBack: () => void }) {
  const send = async () => {
    if (Platform.OS !== "web" && (await SMS.isAvailableAsync())) await SMS.sendSMSAsync([SMS_NUMBER], rg1);
    else Linking.openURL(`sms:${SMS_NUMBER}?body=${encodeURIComponent(rg1)}`);
  };
  return (
    <ScrollView contentContainerStyle={st.pad}>
      <Text style={st.h1}>{s.sms}</Text>
      <Text style={{ color: C.ink2, marginTop: 6 }}>{s.smsHelp}</Text>
      <View style={st.smsBox}>
        <Text style={[st.mono, { color: "#E2E8F0", fontSize: 13 }]}>{rg1}</Text>
        <Text style={[st.mono, { color: "#64748B", marginTop: 8, fontSize: 11 }]}>{rg1.length}/160 · GSM-7 · RG1</Text>
      </View>
      <Pressable onPress={send} style={[st.bigBtn, { backgroundColor: C.brand, alignSelf: "stretch" }]}>
        <Text style={st.bigBtnText}>✉ SMS → {SMS_NUMBER}</Text>
      </Pressable>
      <Pressable onPress={() => Linking.openURL("tel:112")} style={[st.bigBtn, { backgroundColor: C.p1, alignSelf: "stretch" }]}>
        <Text style={st.bigBtnText}>📞 {s.call112}</Text>
      </Pressable>
      <Pressable onPress={onBack} style={{ padding: 14, alignItems: "center" }}>
        <Text style={{ color: C.mute }}>← {s.back}</Text>
      </Pressable>
    </ScrollView>
  );
}

function CallScreen({ s, url, onBack }: { s: ReturnType<typeof t>; url: string; onBack: () => void }) {
  let body: React.ReactNode;
  if (Platform.OS === "web") {
    body = React.createElement("iframe", { src: url, allow: "microphone; autoplay", style: { border: 0, width: "100%", height: "100%" } });
  } else {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { WebView } = require("react-native-webview");
    body = (
      <WebView
        source={{ uri: url }}
        style={{ flex: 1 }}
        mediaPlaybackRequiresUserAction={false}
        allowsInlineMediaPlayback
        mediaCapturePermissionGrantType="grant"
        javaScriptEnabled
      />
    );
  }
  return (
    <View style={{ flex: 1 }}>
      <Pressable onPress={onBack} style={{ padding: 12 }}>
        <Text style={{ color: C.ink2, fontWeight: "600" }}>← {s.back}</Text>
      </Pressable>
      <View style={{ flex: 1 }}>{body}</View>
    </View>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#fff" },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingTop: Platform.OS === "android" ? 36 : 10, paddingBottom: 6 },
  logo: { fontSize: 24, fontWeight: "800", color: C.ink, letterSpacing: -0.5 },
  chip: { borderWidth: 1, borderColor: C.line, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  pad: { padding: 20, paddingBottom: 40 },
  sub: { color: C.mute, fontSize: 14 },
  rideCard: { marginTop: 14, borderRadius: 16, borderWidth: 1, borderColor: C.line, padding: 16, backgroundColor: C.soft },
  dot: { width: 10, height: 10, borderRadius: 5 },
  metric: { flex: 1, borderRadius: 12, borderWidth: 1, borderColor: C.line, padding: 12, backgroundColor: "#fff" },
  metricVal: { fontSize: 30, fontWeight: "800", color: C.ink, fontVariant: ["tabular-nums"] },
  mono: { fontFamily: Platform.select({ ios: "Menlo", android: "monospace", default: "monospace" }), fontSize: 12 },
  btn: { borderRadius: 12, paddingVertical: 14, alignItems: "center" },
  btnText: { color: "#fff", fontWeight: "800", fontSize: 16 },
  btnGhost: { borderRadius: 12, paddingVertical: 12, alignItems: "center", borderWidth: 1, borderColor: C.line, marginTop: 10 },
  sosOuter: { width: 200, height: 200, borderRadius: 100, backgroundColor: C.p1, alignItems: "center", justifyContent: "center", overflow: "hidden", borderWidth: 8, borderColor: "#FBD5C4" },
  sosFill: { position: "absolute", bottom: 0, left: 0, right: 0, backgroundColor: "#7C2D12" },
  sosText: { color: "#fff", fontSize: 52, fontWeight: "900", letterSpacing: 2 },
  sosHint: { color: "#FFE4D6", fontWeight: "700", marginTop: 2 },
  simNote: { textAlign: "center", color: C.mute, fontSize: 12, marginTop: 18 },
  h1: { fontSize: 24, fontWeight: "800", color: C.ink },
  h2: { fontSize: 16, fontWeight: "800", color: C.ink },
  ring: { width: 210, height: 210, borderRadius: 105, borderWidth: 14, borderColor: C.brand, alignItems: "center", justifyContent: "center", marginVertical: 26, backgroundColor: "#fff" },
  ringNum: { fontSize: 72, fontWeight: "900", color: C.ink, fontVariant: ["tabular-nums"] },
  bigBtn: { borderRadius: 16, paddingVertical: 18, paddingHorizontal: 24, alignItems: "center", alignSelf: "stretch", marginTop: 12 },
  bigBtnText: { color: "#fff", fontWeight: "800", fontSize: 18 },
  prio: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4 },
  offline: { marginTop: 10, backgroundColor: "#FEF3C7", color: "#92400E", padding: 10, borderRadius: 10, fontWeight: "700" },
  firstAid: { marginTop: 14, backgroundColor: "#FFF4EE", borderColor: "#FBD5C4", borderWidth: 1, borderRadius: 12, padding: 12 },
  card: { marginTop: 12, borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 12, gap: 10 },
  claimRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  qCard: { marginTop: 10, borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 14 },
  ans: { flex: 1, borderRadius: 10, borderWidth: 1.5, borderColor: C.line, paddingVertical: 12, alignItems: "center" },
  smsBox: { marginTop: 16, backgroundColor: C.night, borderRadius: 14, padding: 16 },
  toast: { position: "absolute", bottom: 30, left: 20, right: 20, backgroundColor: C.ink, borderRadius: 12, padding: 14 },
  toastText: { color: "#fff", fontWeight: "600", textAlign: "center" },
});
