import AsyncStorage from "@react-native-async-storage/async-storage";

const BASE = process.env.EXPO_PUBLIC_BACKEND_URL;

async function req(path: string, opts: RequestInit = {}) {
  const res = await fetch(`${BASE}/api${path}`, {
    ...opts,
    headers: { "Content-Type": "application/json", ...(opts.headers || {}) },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`${res.status} ${text}`);
  }
  return res.json();
}

export const api = {
  register: (body: any) => req("/auth/register", { method: "POST", body: JSON.stringify(body) }),
  login: (body: any) => req("/auth/login", { method: "POST", body: JSON.stringify(body) }),
  otpSend: (phone: string) => req("/auth/otp/send", { method: "POST", body: JSON.stringify({ phone }) }),
  otpVerify: (phone: string, otp: string) => req("/auth/otp/verify", { method: "POST", body: JSON.stringify({ phone, otp }) }),
  googleLogin: (email: string, name: string, language: string) =>
    req("/auth/google", { method: "POST", body: JSON.stringify({ email, name, language }) }),
  deleteUser: (id: string) => req(`/auth/${id}`, { method: "DELETE" }),
  lands: (userId: string) => req(`/lands/${userId}`),
  createLand: (body: any) => req("/lands", { method: "POST", body: JSON.stringify(body) }),
  deleteLand: (id: string) => req(`/lands/${id}`, { method: "DELETE" }),
  weather: (lat = 16.5062, lon = 80.648) => req(`/weather?lat=${lat}&lon=${lon}`),
  prices: (market = "local") => req(`/prices?market=${market}`),
  diagnose: (body: any) => req("/diagnose", { method: "POST", body: JSON.stringify(body) }),
  diagnoseVerify: (body: any) => req("/diagnose/verify", { method: "POST", body: JSON.stringify(body) }),
  chat: (body: any) => req("/chat", { method: "POST", body: JSON.stringify(body) }),
  schemes: () => req("/schemes"),
  stt: (audio_base64: string, language: string, filename = "audio.webm") =>
    req("/stt", { method: "POST", body: JSON.stringify({ audio_base64, language, filename }) }),
  saveReport: (body: any) => req("/reports", { method: "POST", body: JSON.stringify(body) }),
  reports: (userId: string) => req(`/reports/${userId}`),
};

const K = { user: "kisan.user", onboarded: "kisan.onboarded", language: "kisan.language" };

export const store = {
  async getUser() {
    const raw = await AsyncStorage.getItem(K.user);
    return raw ? JSON.parse(raw) : null;
  },
  async setUser(u: any) {
    await AsyncStorage.setItem(K.user, JSON.stringify(u));
  },
  async clearUser() {
    await AsyncStorage.removeItem(K.user);
    await AsyncStorage.removeItem(K.onboarded);
  },
  async setOnboarded() {
    await AsyncStorage.setItem(K.onboarded, "1");
  },
  async isOnboarded() {
    return (await AsyncStorage.getItem(K.onboarded)) === "1";
  },
  async setLanguage(lang: string) {
    await AsyncStorage.setItem(K.language, lang);
  },
  async getLanguage() {
    return (await AsyncStorage.getItem(K.language)) || "te";
  },
};

export const t = {
  en: {
    welcome: "Welcome, Farmer",
    home: "Home",
    prices: "Prices",
    talkAi: "TALK AI",
    weather: "Weather",
    schemes: "Schemes",
    importantAlerts: "Important Alerts",
    cropAnalysis: "Crop Analysis",
    uploadPhoto: "Upload Photo",
    takePhoto: "Take Photo",
    analyze: "Analyze & Suggest",
    myLands: "My Lands",
    addLand: "Add Land",
    community: "Community",
    learnFarming: "Learn Farming",
    describeProblem: "Describe Problem...",
  },
  te: {
    welcome: "నమస్తే, రైతుగారు",
    home: "హోమ్",
    prices: "ధరలు",
    talkAi: "మాట్లాడు",
    weather: "వాతావరణం",
    schemes: "పథకాలు",
    importantAlerts: "ముఖ్యమైన హెచ్చరికలు",
    cropAnalysis: "పంట విశ్లేషణ",
    uploadPhoto: "ఫోటో అప్‌లోడ్",
    takePhoto: "ఫోటో తీయండి",
    analyze: "విశ్లేషించండి",
    myLands: "నా భూములు",
    addLand: "భూమి జోడించండి",
    community: "సంఘం",
    learnFarming: "నేర్చుకోండి",
    describeProblem: "సమస్యను వివరించండి...",
  },
  hi: {
    welcome: "नमस्ते, किसान जी",
    home: "होम",
    prices: "दाम",
    talkAi: "बात करें",
    weather: "मौसम",
    schemes: "योजनाएं",
    importantAlerts: "महत्वपूर्ण चेतावनी",
    cropAnalysis: "फसल विश्लेषण",
    uploadPhoto: "फोटो अपलोड",
    takePhoto: "फोटो लें",
    analyze: "विश्लेषण करें",
    myLands: "मेरी जमीन",
    addLand: "जमीन जोड़ें",
    community: "समुदाय",
    learnFarming: "सीखें",
    describeProblem: "समस्या बताएं...",
  },
} as any;
