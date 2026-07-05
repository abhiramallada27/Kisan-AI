import { View, Text, StyleSheet, Modal, Pressable, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef, useState } from "react";
import { Animated, Easing } from "react-native";
import { colors, spacing, radius, font, shadow } from "@/src/theme";

// Web Speech API wrapper
function useWebSpeech(lang: string, onResult: (text: string) => void, onEnd: () => void) {
  const recRef = useRef<any>(null);
  const start = () => {
    if (Platform.OS !== "web") return false;
    // @ts-ignore
    const SR = typeof window !== "undefined" && (window.SpeechRecognition || window.webkitSpeechRecognition);
    if (!SR) return false;
    const r = new SR();
    r.lang = lang === "te" ? "te-IN" : lang === "hi" ? "hi-IN" : "en-IN";
    r.continuous = false;
    r.interimResults = true;
    let final = "";
    r.onresult = (e: any) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) final += t;
        else interim += t;
      }
      onResult(final || interim);
    };
    r.onend = () => { if (final) onResult(final); onEnd(); };
    r.onerror = () => onEnd();
    r.start();
    recRef.current = r;
    return true;
  };
  const stop = () => { try { recRef.current?.stop(); } catch {} };
  return { start, stop };
}

export default function VoiceListenModal({
  visible, onClose, onTranscript, lang,
}: {
  visible: boolean;
  onClose: () => void;
  onTranscript: (text: string) => void;
  lang: string;
}) {
  const [text, setText] = useState("");
  const [supported, setSupported] = useState(true);
  const pulse1 = useRef(new Animated.Value(0.8)).current;
  const pulse2 = useRef(new Animated.Value(0.8)).current;
  const pulse3 = useRef(new Animated.Value(0.8)).current;

  const speech = useWebSpeech(
    lang,
    (t) => setText(t),
    () => { /* natural end */ }
  );

  useEffect(() => {
    if (!visible) return;
    setText("");
    const started = speech.start();
    setSupported(started);

    const animate = (v: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(v, { toValue: 1.4, duration: 900, easing: Easing.out(Easing.ease), useNativeDriver: true }),
          Animated.timing(v, { toValue: 0.8, duration: 900, easing: Easing.in(Easing.ease), useNativeDriver: true }),
        ])
      );

    const anims = [animate(pulse1, 0), animate(pulse2, 300), animate(pulse3, 600)];
    anims.forEach((a) => a.start());
    return () => {
      anims.forEach((a) => a.stop());
      speech.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const done = () => {
    speech.stop();
    if (text.trim()) onTranscript(text.trim());
    onClose();
  };

  const cancel = () => {
    speech.stop();
    onClose();
  };

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={cancel}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>Listening...</Text>
          <Text style={styles.subtitle}>
            {supported ? "Speak in Telugu, Hindi or English" : "Voice not available in this browser — type instead"}
          </Text>

          <View style={styles.orbWrap}>
            <Animated.View style={[styles.ring, styles.ring3, { transform: [{ scale: pulse3 }], opacity: 0.25 }]} />
            <Animated.View style={[styles.ring, styles.ring2, { transform: [{ scale: pulse2 }], opacity: 0.4 }]} />
            <Animated.View style={[styles.ring, styles.ring1, { transform: [{ scale: pulse1 }], opacity: 0.6 }]} />
            <View style={styles.micCircle}>
              <Ionicons name="mic" size={44} color="#fff" />
            </View>
          </View>

          <View style={styles.transcriptBox}>
            <Text style={styles.transcript} testID="voice-transcript">
              {text || (supported ? "…" : "Voice not supported here")}
            </Text>
          </View>

          <View style={styles.btnRow}>
            <Pressable style={[styles.btn, { backgroundColor: "#E5E7EB" }]} onPress={cancel} testID="voice-cancel">
              <Text style={{ color: colors.onSurface, fontWeight: "700" }}>Cancel</Text>
            </Pressable>
            <Pressable style={[styles.btn, { backgroundColor: colors.brand }]} onPress={done} testID="voice-done">
              <Ionicons name="checkmark" size={18} color="#fff" />
              <Text style={{ color: "#fff", fontWeight: "800", marginLeft: 4 }}>Done</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", alignItems: "center", justifyContent: "center", padding: spacing.lg },
  card: { backgroundColor: "#fff", padding: spacing.xl, borderRadius: radius.xl, width: "100%", maxWidth: 380, alignItems: "center", ...shadow.strong },
  title: { fontSize: font.xxl, fontWeight: "800", color: colors.brand },
  subtitle: { fontSize: font.md, color: colors.muted, marginTop: 4, textAlign: "center" },
  orbWrap: { width: 200, height: 200, alignItems: "center", justifyContent: "center", marginTop: spacing.lg },
  ring: { position: "absolute", borderRadius: 100, backgroundColor: colors.brand },
  ring1: { width: 120, height: 120 },
  ring2: { width: 150, height: 150 },
  ring3: { width: 180, height: 180 },
  micCircle: {
    width: 96, height: 96, borderRadius: 48, backgroundColor: colors.brand,
    alignItems: "center", justifyContent: "center",
    borderWidth: 4, borderColor: "#fff", ...shadow.strong,
  },
  transcriptBox: { marginTop: spacing.lg, backgroundColor: colors.surfaceTertiary, borderRadius: radius.md, padding: spacing.md, width: "100%", minHeight: 60 },
  transcript: { fontSize: font.md, color: colors.onSurface, lineHeight: 22, textAlign: "center" },
  btnRow: { flexDirection: "row", gap: spacing.md, marginTop: spacing.lg, width: "100%" },
  btn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", padding: spacing.md, borderRadius: radius.pill },
});
