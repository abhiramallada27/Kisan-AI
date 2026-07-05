import { View, Text, StyleSheet, Modal, Pressable, Platform, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef, useState } from "react";
import { Animated, Easing } from "react-native";
import { colors, spacing, radius, font, shadow } from "@/src/theme";

const BACKEND = process.env.EXPO_PUBLIC_BACKEND_URL;
const BAR_COUNT = 5;

export default function VoiceListenModal({
  visible, onClose, onTranscript, lang,
}: {
  visible: boolean;
  onClose: () => void;
  onTranscript: (text: string) => void;
  lang: string;
}) {
  const [state, setState] = useState<"idle" | "recording" | "processing" | "error">("idle");
  const [text, setText] = useState("");
  const [errMsg, setErrMsg] = useState("");

  const bars = useRef(Array.from({ length: BAR_COUNT }, () => new Animated.Value(0.3))).current;

  const mediaRecorderRef = useRef<any>(null);
  const chunksRef = useRef<any[]>([]);
  const streamRef = useRef<any>(null);
  const audioCtxRef = useRef<any>(null);
  const analyserRef = useRef<any>(null);
  const rafRef = useRef<any>(null);

  const startBarAnimation = () => {
    // Idle animation loop while recording (fluctuating heights)
    const loops = bars.map((b, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 80),
          Animated.timing(b, { toValue: 1, duration: 350, easing: Easing.out(Easing.ease), useNativeDriver: false }),
          Animated.timing(b, { toValue: 0.35, duration: 350, easing: Easing.in(Easing.ease), useNativeDriver: false }),
        ])
      )
    );
    loops.forEach((l) => l.start());
    return loops;
  };

  const startLiveAmpAnimation = () => {
    // If we have real audio analyser (web), drive bars from RMS
    const tick = () => {
      const a = analyserRef.current;
      if (!a) return;
      const arr = new Uint8Array(a.frequencyBinCount);
      a.getByteFrequencyData(arr);
      // sample 5 buckets
      const step = Math.floor(arr.length / BAR_COUNT);
      for (let i = 0; i < BAR_COUNT; i++) {
        let s = 0;
        for (let j = 0; j < step; j++) s += arr[i * step + j];
        const avg = s / step / 255; // 0..1
        Animated.timing(bars[i], { toValue: Math.max(0.15, Math.min(1, avg * 1.8)), duration: 100, useNativeDriver: false }).start();
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    tick();
  };

  const startRecording = async () => {
    setText("");
    setErrMsg("");
    setState("recording");

    if (Platform.OS !== "web") {
      // Mobile fallback: just show fluctuating bars, user can tap Done and we'll just close
      startBarAnimation();
      setErrMsg("Native voice capture requires a dev build. In this preview, please type your message.");
      return;
    }

    try {
      // @ts-ignore
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // AudioContext for live analyser
      // @ts-ignore
      const AC = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AC();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      source.connect(analyser);
      analyserRef.current = analyser;
      startLiveAmpAnimation();

      // MediaRecorder
      // @ts-ignore
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : "audio/webm";
      // @ts-ignore
      const mr = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];
      mr.ondataavailable = (e: any) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mr.onstop = async () => {
        // stop analyser + stream
        try { cancelAnimationFrame(rafRef.current); } catch {}
        try { streamRef.current?.getTracks().forEach((t: any) => t.stop()); } catch {}
        try { audioCtxRef.current?.close(); } catch {}
        analyserRef.current = null;

        const blob = new Blob(chunksRef.current, { type: mimeType });
        if (blob.size < 800) {
          setErrMsg("Recording too short. Please try again.");
          setState("error");
          return;
        }
        setState("processing");
        try {
          const b64 = await blobToBase64(blob);
          const res = await fetch(`${BACKEND}/api/stt`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ audio_base64: b64, filename: "audio.webm", language: lang }),
          });
          if (!res.ok) throw new Error(await res.text());
          const j = await res.json();
          const t = (j.text || "").trim();
          setText(t);
          if (t) {
            onTranscript(t);
            onClose();
          } else {
            setErrMsg("No speech detected. Please try again.");
            setState("error");
          }
        } catch (e: any) {
          setErrMsg("Transcription failed. Please try again.");
          setState("error");
        }
      };
      mr.start();
      mediaRecorderRef.current = mr;
    } catch (e: any) {
      setErrMsg("Microphone permission denied. Please allow mic access.");
      setState("error");
      startBarAnimation();
    }
  };

  const stopRecording = () => {
    try { mediaRecorderRef.current?.stop(); } catch {}
  };

  const cleanup = () => {
    try { mediaRecorderRef.current?.stop(); } catch {}
    try { cancelAnimationFrame(rafRef.current); } catch {}
    try { streamRef.current?.getTracks().forEach((t: any) => t.stop()); } catch {}
    try { audioCtxRef.current?.close(); } catch {}
    analyserRef.current = null;
    mediaRecorderRef.current = null;
    streamRef.current = null;
  };

  useEffect(() => {
    if (visible) startRecording();
    else cleanup();
    return () => cleanup();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const close = () => { cleanup(); onClose(); };

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={close}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>
            {state === "recording" ? "Listening..." : state === "processing" ? "Transcribing..." : state === "error" ? "Try Again" : "Ready"}
          </Text>
          <Text style={styles.subtitle}>Speak in Telugu, Hindi or English</Text>

          {/* Equalizer Bars */}
          <View style={styles.orbCircle}>
            <View style={styles.barsWrap}>
              {bars.map((b, i) => (
                <Animated.View
                  key={i}
                  style={[
                    styles.bar,
                    { height: b.interpolate({ inputRange: [0, 1], outputRange: [12, 90] }) },
                  ]}
                />
              ))}
            </View>
          </View>

          {/* Transcript / Status */}
          <View style={styles.transcriptBox}>
            {state === "processing" ? (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <ActivityIndicator color={colors.brand} />
                <Text style={styles.transcript}>Converting your speech to text…</Text>
              </View>
            ) : state === "error" ? (
              <Text style={[styles.transcript, { color: colors.error }]} testID="voice-error">{errMsg}</Text>
            ) : (
              <Text style={styles.transcript} testID="voice-transcript">
                {text || (Platform.OS !== "web" ? errMsg : "Speak now — your words appear here")}
              </Text>
            )}
          </View>

          {/* Action buttons */}
          {state === "recording" ? (
            <Pressable style={styles.stopBtn} onPress={stopRecording} testID="voice-stop">
              <Ionicons name="stop" size={20} color="#fff" />
              <Text style={styles.stopText}>Stop & Send</Text>
            </Pressable>
          ) : state === "error" ? (
            <View style={styles.btnRow}>
              <Pressable style={[styles.btn, { backgroundColor: "#E5E7EB" }]} onPress={close} testID="voice-cancel">
                <Text style={{ color: colors.onSurface, fontWeight: "800" }}>Cancel</Text>
              </Pressable>
              <Pressable style={[styles.btn, { backgroundColor: colors.brand }]} onPress={startRecording} testID="voice-retry">
                <Ionicons name="mic" size={18} color="#fff" />
                <Text style={{ color: "#fff", fontWeight: "800", marginLeft: 4 }}>Try Again</Text>
              </Pressable>
            </View>
          ) : (
            <Pressable style={[styles.btn, { backgroundColor: "#E5E7EB", alignSelf: "stretch" }]} onPress={close} testID="voice-cancel">
              <Text style={{ color: colors.onSurface, fontWeight: "800" }}>Cancel</Text>
            </Pressable>
          )}
        </View>
      </View>
    </Modal>
  );
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onloadend = () => {
      const dataUrl = r.result as string;
      const base64 = dataUrl.split(",")[1] || "";
      resolve(base64);
    };
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", alignItems: "center", justifyContent: "center", padding: spacing.lg },
  card: { backgroundColor: "#fff", padding: spacing.xl, borderRadius: radius.xl, width: "100%", maxWidth: 380, alignItems: "center", ...shadow.strong },
  title: { fontSize: font.xxl, fontWeight: "800", color: colors.brand },
  subtitle: { fontSize: font.md, color: colors.muted, marginTop: 4, textAlign: "center" },
  orbCircle: {
    width: 200, height: 200, borderRadius: 100, backgroundColor: "#25E5E5",
    alignItems: "center", justifyContent: "center", marginTop: spacing.lg,
    ...shadow.strong,
  },
  barsWrap: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, height: 100 },
  bar: { width: 12, backgroundColor: "#000", borderRadius: 6 },
  transcriptBox: { marginTop: spacing.lg, backgroundColor: colors.surfaceTertiary, borderRadius: radius.md, padding: spacing.md, width: "100%", minHeight: 60, alignItems: "center", justifyContent: "center" },
  transcript: { fontSize: font.md, color: colors.onSurface, lineHeight: 22, textAlign: "center" },
  stopBtn: { marginTop: spacing.lg, alignSelf: "stretch", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, padding: spacing.md, borderRadius: radius.pill, backgroundColor: colors.error },
  stopText: { color: "#fff", fontWeight: "800", fontSize: font.md },
  btnRow: { flexDirection: "row", gap: spacing.md, marginTop: spacing.lg, width: "100%" },
  btn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", padding: spacing.md, borderRadius: radius.pill },
});
