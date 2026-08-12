import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { AppFrame } from "../components/AppFrame";
import { C, body, display } from "../theme";

const KPIS = [
  { label: "Pacientes ativos", value: 48, suffix: "" },
  { label: "Follow-ups hoje", value: 12, suffix: "" },
  { label: "Receita do mês", value: 8740, prefix: "R$ " },
];

const BARS = [42, 58, 47, 72, 65, 88, 96];
const MONTHS = ["Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago"];

export const Scene2Dashboard: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({ frame, fps, config: { damping: 200 }, durationInFrames: 34 });
  const label = interpolate(frame, [4, 24], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ position: "absolute", top: 74, left: 240, opacity: label, transform: `translateY(${interpolate(label, [0, 1], [18, 0])}px)` }}>
        <span style={{ fontFamily: display, fontSize: 52, color: C.ink }}>
          Tudo do consultório <em style={{ color: C.olive }}>em um só painel</em>
        </span>
      </div>

      <div
        style={{
          transform: `translateY(${interpolate(enter, [0, 1], [160, 90])}px) scale(${interpolate(enter, [0, 1], [0.92, 0.82])})`,
          opacity: enter,
        }}
      >
        <AppFrame activeNav="Painel">
          <p style={{ fontFamily: body, fontSize: 15, letterSpacing: 3, textTransform: "uppercase", color: C.inkSoft, margin: 0 }}>
            Bom dia, Malu
          </p>
          <h2 style={{ fontFamily: display, fontSize: 44, color: C.ink, margin: "10px 0 34px" }}>Visão geral</h2>

          <div style={{ display: "flex", gap: 22 }}>
            {KPIS.map((k, i) => {
              const s = spring({ frame: frame - 20 - i * 7, fps, config: { damping: 18, stiffness: 110 } });
              const count = Math.round(interpolate(s, [0, 1], [0, k.value]));
              return (
                <div
                  key={k.label}
                  style={{
                    flex: 1,
                    padding: "26px 28px",
                    borderRadius: 18,
                    background: i === 0 ? C.olive : "#F6F8EF",
                    border: `1px solid ${C.line}`,
                    opacity: s,
                    transform: `translateY(${interpolate(s, [0, 1], [40, 0])}px)`,
                  }}
                >
                  <p style={{ margin: 0, fontSize: 15, color: i === 0 ? "rgba(255,255,255,0.8)" : C.inkSoft }}>{k.label}</p>
                  <p
                    style={{
                      margin: "12px 0 0",
                      fontFamily: display,
                      fontSize: 52,
                      fontWeight: 600,
                      color: i === 0 ? "#fff" : C.ink,
                    }}
                  >
                    {k.prefix ?? ""}
                    {count.toLocaleString("pt-BR")}
                  </p>
                </div>
              );
            })}
          </div>

          <div style={{ marginTop: 30, padding: "26px 28px", borderRadius: 18, border: `1px solid ${C.line}`, background: "#fff" }}>
            <p style={{ margin: 0, fontFamily: body, fontSize: 17, fontWeight: 700, color: C.ink }}>Receita mensal</p>
            <div style={{ marginTop: 24, display: "flex", alignItems: "flex-end", gap: 26, height: 232 }}>
              {BARS.map((h, i) => {
                const s = spring({ frame: frame - 40 - i * 5, fps, config: { damping: 16, stiffness: 120 } });
                return (
                  <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
                    <div
                      style={{
                        width: "100%",
                        height: (h / 100) * 200 * s,
                        borderRadius: 12,
                        background: i === BARS.length - 1 ? C.gold : `${C.olive}${i % 2 ? "cc" : "99"}`,
                      }}
                    />
                    <span style={{ fontSize: 14, color: C.inkSoft }}>{MONTHS[i]}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </AppFrame>
      </div>
    </AbsoluteFill>
  );
};
