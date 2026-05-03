export const Colors = {
  primary: "#0066FF",
  primaryDark: "#0047CC",
  primaryLight: "#4D94FF",
  secondary: "#00C2A8",
  secondaryLight: "#33D9C4",
  accent: "#FF6B35",
  accentLight: "#FF8C5A",

  severe: "#FF3B30",
  moderate: "#FF9500",
  minor: "#34C759",
  severeBg: "rgba(255, 59, 48, 0.12)",
  moderateBg: "rgba(255, 149, 0, 0.12)",
  minorBg: "rgba(52, 199, 89, 0.12)",

  critical: "#FF2D55",
  criticalBg: "rgba(255, 45, 85, 0.12)",

  background: "#F0F4FF",
  surface: "#FFFFFF",
  surfaceSecondary: "#F5F8FF",
  surfaceTertiary: "#EBF0FF",
  border: "#E0E8FF",
  borderLight: "#F0F4FF",

  text: "#0A1628",
  textSecondary: "#4A5568",
  textTertiary: "#8896A8",
  textInverse: "#FFFFFF",

  tabActive: "#0066FF",
  tabInactive: "#9EB3CC",

  gradientStart: "#0066FF",
  gradientEnd: "#00C2A8",
  gradientAccent: "#FF6B35",

  cardShadow: "rgba(0, 102, 255, 0.08)",
  overlay: "rgba(0, 20, 60, 0.6)",
};

export default {
  light: {
    text: Colors.text,
    background: Colors.background,
    tint: Colors.primary,
    tabIconDefault: Colors.tabInactive,
    tabIconSelected: Colors.primary,
  },
};
