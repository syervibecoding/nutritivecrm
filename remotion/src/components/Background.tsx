import { AbsoluteFill, useCurrentFrame } from "remotion";
import { C } from "../theme";

export const Background: React.FC = () => {
  const frame = useCurrentFrame();
  const drift = Math.sin(frame / 90) * 40;
  const drift2 = Math.cos(frame / 120) * 55;

  return (
    <AbsoluteFill style={{ backgroundColor: C.cream }}>
      <div
        style={{
          position: "absolute",
          width: 1400,
          height: 1400,
          left: -300 + drift,
          top: -500 - drift2 * 0.4,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${C.olive}22 0%, transparent 65%)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          width: 1200,
          height: 1200,
          right: -350 - drift,
          bottom: -450 + drift2 * 0.5,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${C.gold}1f 0%, transparent 62%)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(120% 90% at 50% 0%, transparent 55%, ${C.creamDeep} 100%)`,
        }}
      />
    </AbsoluteFill>
  );
};

export const Leaf: React.FC<{ size?: number; color?: string }> = ({ size = 28, color = "#fff" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round">
    <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
    <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
  </svg>
);
