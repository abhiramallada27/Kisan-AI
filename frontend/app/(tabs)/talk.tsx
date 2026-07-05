import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, ActivityIndicator, KeyboardAvoidingView, Platform } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useEffect, useRef, useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import * as Speech from "expo-speech";
import { colors, spacing, radius, font, shadow } from "@/src/theme";
import { api, store } from "@/src/api";
import VoiceListenModal from "@/src/components/VoiceListenModal";

type Msg = {
  role: "user" | "ai";
  text: string;
  translation?: string;
  needsVerification?: boolean;
  followUp?: string[];
  confidence?: number;
};

const SAMPLE_TE = "నా వరి ఆకులు పసుపు రంగులోకి మారుతున్నాయి. దీనికి కారణం ఏమిటి?";
const SAMPLE_TRANSLATION = "My paddy leaves are turning yellow. What is the reason?";

export default function Talk() {
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [lang, setLang] = useState("te");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [sessionId] = useState(() => `sess-${Date.now()}`);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [voiceOpen, setVoiceOpen] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    store.getLanguage().then(setLang);
  }, []);

  useEffect(() => {
    // Auto-scroll on new message
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
  }, [msgs]);

  const send = async (text: string, imgB64?: string) => {
    if (!text.trim() && !imgB64) return;
    const userMsg: Msg = { role: "user", text, translation: lang === "te" && text === SAMPLE_TE ? SAMPLE_TRANSLATION : undefined };
    setMsgs((p) => [...p, userMsg]);
    setInput("");
    setBusy(true);
    try {
      const res = await api.chat({ session_id: sessionId, message: text, language: lang, image_base64: imgB64 });
      const ai: Msg = {
        role: "ai",
        text: res.reply,
        needsVerification: res.needs_verification,
        followUp: res.follow_up_questions || [],
        confidence: res.confidence,
      };
      setMsgs((p) => [...p, ai]);
      // TTS
      try { Speech.speak(res.reply, { language: lang === "te" ? "te-IN" : lang === "hi" ? "hi-IN" : "en-IN", rate: 0.9 }); } catch {}
    } catch (e: any) {
      setMsgs((p) => [...p, { role: "ai", text: "AI temporarily unavailable. Please try again." }]);
    } finally {
      setBusy(false);
    }
  };

  const pickPhoto = async (fromCamera: boolean) => {
    const perm = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const res = fromCamera
      ? await ImagePicker.launchCameraAsync({ base64: true, quality: 0.6 })
      : await ImagePicker.launchImageLibraryAsync({ base64: true, quality: 0.6 });
    if (res.canceled) return;
    const a = res.assets[0];
    if (a.base64) {
      send("Please analyze this crop photo and diagnose any disease.", a.base64);
    }
  };

  const submitVerification = async (idx: number) => {
    const original = msgs[idx];
    if (!original.followUp) return;
    setBusy(true);
    try {
      const answerList = original.followUp.map((q, i) => ({ question: q, answer: answers[idx * 100 + i] || "No" }));
      const res = await api.diagnoseVerify({
        initial_diagnosis: original.text.slice(0, 100),
        initial_confidence: original.confidence || 70,
        answers: answerList,
        language: lang,
      });
      setMsgs((p) => [...p, { role: "ai", text: `✓ Confirmed (${res.confidence}%): ${res.advice}` }]);
      try { Speech.speak(res.advice, { language: lang === "te" ? "te-IN" : "en-IN", rate: 0.9 }); } catch {}
    } catch (e) {
      setMsgs((p) => [...p, { role: "ai", text: "Verification failed." }]);
    } finally {
      setBusy(false);
    }
  };

  const showEmpty = msgs.length === 0;

  return (
    <SafeAreaView edges={["top"]} style={styles.root}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        {/* Sticky header */}
        <View style={styles.topBar}>
          <View style={styles.avatarSmall}><Ionicons name="person" size={16} color="#fff" /></View>
          <Text style={styles.brand}>Kisan AI</Text>
          <View style={styles.offlinePill}>
            <MaterialCommunityIcons name="wifi-off" size={12} color={colors.muted} />
            <Text style={styles.offlineText}>Offline</Text>
          </View>
        </View>

        <ScrollView ref={scrollRef} contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <Text style={styles.title}>Talk to AI</Text>
          <Text style={styles.subtitle}>Ask any question about your crops in Telugu or English.</Text>

          {showEmpty && (
            <Pressable
              testID="sample-prompt"
              style={[styles.userBubble, { alignSelf: "flex-end", marginTop: spacing.xl }]}
              onPress={() => send(SAMPLE_TE)}
            >
              <Text style={styles.userText}>{SAMPLE_TE}</Text>
              <Text style={styles.userTranslate}>Translation: {SAMPLE_TRANSLATION}</Text>
              <Text style={styles.tapHint}>Tap to send this sample →</Text>
            </Pressable>
          )}

          {msgs.map((m, idx) =>
            m.role === "user" ? (
              <View key={idx} style={styles.userBubble} testID={`msg-user-${idx}`}>
                <Text style={styles.userText}>{m.text}</Text>
                {!!m.translation && <Text style={styles.userTranslate}>Translation: {m.translation}</Text>}
              </View>
            ) : (
              <View key={idx} style={styles.aiBubble} testID={`msg-ai-${idx}`}>
                <View style={styles.aiHeader}>
                  <View style={styles.aiDot} />
                  <Text style={styles.aiTitle}>Kisan AI Analysis</Text>
                </View>
                <Text style={styles.aiBody}>{m.text}</Text>

                {m.needsVerification && m.followUp && m.followUp.length > 0 && (
                  <View style={styles.verifyBox} testID={`verify-${idx}`}>
                    <View style={styles.verifyHeader}>
                      <Ionicons name="shield-checkmark" size={18} color={colors.warning} />
                      <Text style={styles.verifyTitle}>Dual Verification Required</Text>
                    </View>
                    <Text style={styles.verifyPrompt}>To be more sure, please answer:</Text>
                    {m.followUp.map((q, qi) => {
                      const key = idx * 100 + qi;
                      const val = answers[key];
                      return (
                        <View key={qi} style={{ marginTop: spacing.sm }}>
                          <Text style={styles.qText}>{q}</Text>
                          <View style={{ flexDirection: "row", gap: spacing.sm, marginTop: spacing.xs }}>
                            {["Yes", "No"].map((opt) => (
                              <Pressable
                                key={opt}
                                testID={`ans-${idx}-${qi}-${opt}`}
                                style={[styles.ansBtn, val === opt && styles.ansBtnOn]}
                                onPress={() => setAnswers((p) => ({ ...p, [key]: opt }))}
                              >
                                <Text style={[styles.ansText, val === opt && { color: "#fff" }]}>{opt}</Text>
                              </Pressable>
                            ))}
                          </View>
                        </View>
                      );
                    })}
                    <Pressable style={styles.submitVerify} testID={`submit-verify-${idx}`} onPress={() => submitVerification(idx)}>
                      <Text style={styles.submitVerifyText}>Submit Answers</Text>
                    </Pressable>
                  </View>
                )}
              </View>
            )
          )}

          {busy && (
            <View style={[styles.aiBubble, { flexDirection: "row", alignItems: "center", gap: 8 }]}>
              <ActivityIndicator color={colors.brand} />
              <Text style={{ color: colors.muted }}>Analyzing…</Text>
            </View>
          )}

          {/* Quick actions */}
          <View style={styles.quickRow}>
            <Pressable style={styles.quickBtn} onPress={() => pickPhoto(false)} testID="upload-photo-btn">
              <Ionicons name="images-outline" size={20} color={colors.brand} />
              <Text style={styles.quickBtnText}>Upload Photo</Text>
            </Pressable>
            <Pressable style={styles.quickBtn} onPress={() => pickPhoto(true)} testID="take-photo-btn">
              <Ionicons name="camera-outline" size={20} color={colors.brand} />
              <Text style={styles.quickBtnText}>Take Photo</Text>
            </Pressable>
          </View>
        </ScrollView>

        {/* Input */}
        <View style={styles.inputBar}>
          <TextInput
            testID="chat-input"
            placeholder="Type or tap mic to speak..."
            placeholderTextColor={colors.muted}
            value={input}
            onChangeText={setInput}
            style={styles.chatInput}
            onSubmitEditing={() => send(input)}
          />
          {input.trim().length === 0 ? (
            <Pressable style={styles.micInputBtn} onPress={() => setVoiceOpen(true)} testID="talk-mic-btn">
              <Ionicons name="mic" size={22} color="#fff" />
            </Pressable>
          ) : (
            <Pressable style={styles.sendBtn} onPress={() => send(input)} testID="send-btn" disabled={busy}>
              <Ionicons name="send" size={20} color="#fff" />
            </Pressable>
          )}
        </View>

        <VoiceListenModal
          visible={voiceOpen}
          lang={lang}
          onClose={() => setVoiceOpen(false)}
          onTranscript={(t) => { setInput(""); send(t); }}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  topBar: { flexDirection: "row", alignItems: "center", padding: spacing.md, gap: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  avatarSmall: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.brand, alignItems: "center", justifyContent: "center" },
  brand: { fontSize: font.lg, fontWeight: "800", color: colors.brand, flex: 1 },
  offlinePill: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: colors.surfaceTertiary, paddingHorizontal: 8, paddingVertical: 4, borderRadius: radius.pill },
  offlineText: { fontSize: font.sm, color: colors.muted, fontWeight: "600" },

  scroll: { padding: spacing.lg, paddingBottom: 200 },
  title: { fontSize: font.xxxl, fontWeight: "800", color: colors.brand, textAlign: "center", marginTop: spacing.md },
  subtitle: { fontSize: font.md, color: colors.muted, textAlign: "center", marginTop: spacing.xs },

  userBubble: { backgroundColor: colors.brand, borderRadius: radius.lg, padding: spacing.lg, marginTop: spacing.lg, alignSelf: "flex-end", maxWidth: "90%", ...shadow.card },
  userText: { color: "#fff", fontSize: font.lg, fontWeight: "700", lineHeight: 26 },
  userTranslate: { color: "#A7F3D0", fontSize: font.base, fontStyle: "italic", marginTop: spacing.sm },
  tapHint: { color: "#FEF3C7", fontSize: font.sm, marginTop: spacing.sm, textAlign: "right" },

  aiBubble: { backgroundColor: "#fff", borderRadius: radius.lg, borderWidth: 1, borderColor: colors.brandTertiary, padding: spacing.lg, marginTop: spacing.md, ...shadow.card },
  aiHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: spacing.sm },
  aiDot: { width: 16, height: 16, borderRadius: 8, backgroundColor: colors.brandSecondary },
  aiTitle: { fontSize: font.lg, fontWeight: "800", color: colors.brand },
  aiBody: { fontSize: font.md, color: colors.onSurface, lineHeight: 22 },

  verifyBox: { marginTop: spacing.md, backgroundColor: "#FEF3C7", borderRadius: radius.md, padding: spacing.md },
  verifyHeader: { flexDirection: "row", alignItems: "center", gap: 6 },
  verifyTitle: { fontSize: font.md, fontWeight: "800", color: "#B45309" },
  verifyPrompt: { fontSize: font.base, color: colors.onSurface, marginTop: spacing.xs },
  qText: { fontSize: font.md, color: colors.onSurface, fontWeight: "600" },
  ansBtn: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.brand, backgroundColor: "#fff" },
  ansBtnOn: { backgroundColor: colors.brand },
  ansText: { color: colors.brand, fontWeight: "700" },
  submitVerify: { marginTop: spacing.md, backgroundColor: colors.brand, padding: spacing.md, borderRadius: radius.pill, alignItems: "center" },
  submitVerifyText: { color: "#fff", fontWeight: "800" },

  quickRow: { flexDirection: "row", gap: spacing.md, marginTop: spacing.lg },
  quickBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, backgroundColor: "#fff", padding: spacing.md, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.brandTertiary },
  quickBtnText: { color: colors.brand, fontWeight: "700" },

  inputBar: { position: "absolute", bottom: 96, left: spacing.md, right: spacing.md, flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#fff", padding: 6, borderRadius: radius.pill, ...shadow.strong, borderWidth: 1, borderColor: colors.border },
  chatInput: { flex: 1, fontSize: font.md, paddingHorizontal: spacing.sm, paddingVertical: 8, color: colors.onSurface },
  micInputBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.brand, alignItems: "center", justifyContent: "center" },
  sendBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.brand, alignItems: "center", justifyContent: "center" },
});
