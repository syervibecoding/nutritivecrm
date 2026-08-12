import { loadFont as loadDisplay } from "@remotion/google-fonts/Fraunces";
import { loadFont as loadBody } from "@remotion/google-fonts/DMSans";

export const display = loadDisplay("normal", { weights: ["400", "600"], subsets: ["latin"] }).fontFamily;
export const body = loadBody("normal", { weights: ["400", "500", "700"], subsets: ["latin"] }).fontFamily;

export const C = {
  cream: "#F1F3E7",
  creamDeep: "#E6EAD8",
  card: "#FBFCF7",
  ink: "#2A3320",
  inkSoft: "#6B7563",
  olive: "#5C7D3F",
  oliveDark: "#3F5A2A",
  sage: "#9BB183",
  gold: "#DFA411",
  line: "rgba(42,51,32,0.10)",
};

export const shadow = "0 24px 60px -20px rgba(42,51,32,0.28), 0 2px 6px rgba(42,51,32,0.06)";
