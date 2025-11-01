// app/core/theme.ts

export type ThemeMode = "light" | "dark";

export const LightTheme = {
  colors: {
    primary: "#2563EB",
    secondary: "#9333EA",
    background: "#F9FAFB",
    surface: "#FFFFFF",
    text: "#111827",
    muted: "#6B7280",
    border: "#E5E7EB",
    success: "#16A34A",
    warning: "#F59E0B",
    error: "#DC2626",
  },
  typography: {
    fontFamily: "System",
    heading: 20,
    subheading: 16,
    body: 14,
    small: 12,
  },
  spacing: (factor: number) => factor * 8,
  radius: {
    sm: 6,
    md: 12,
    lg: 20,
  },
};

export const DarkTheme = {
  ...LightTheme,
  colors: {
    ...LightTheme.colors,
    background: "#111827",
    surface: "#1F2937",
    text: "#F9FAFB",
    muted: "#9CA3AF",
    border: "#374151",
  },
};

let currentTheme: ThemeMode = "light";

// ✅ Fonction pour obtenir le thème courant
export const getTheme = () => {
  return currentTheme === "light" ? LightTheme : DarkTheme;
};

// ✅ Fonction pour basculer entre clair/sombre
export const toggleTheme = () => {
  currentTheme = currentTheme === "light" ? "dark" : "light";
  return getTheme();
};
