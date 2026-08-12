import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { C, body, display } from "../theme";
import { Leaf } from "../components/Background";

const POINTS = ["Pacientes ilimitados", "Follow-up no WhatsApp", "Agenda e financeiro"];

export const Scene5Close: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const logo = spring({ frame, fps, config: { damping: 15, stiffness: 110 } });
  const price = spring({ frame: frame - 18, fps, config: { damping: 13, stiffness: 100 } });
  const url = interpolate(frame, [56, 82], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const glow = 0.5 + Math.sin(frame / 22) * 0.2;

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div
        style={{
          position: "absolute",
          width: 1000,
          height: 1000,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${C.olive}22 0%, transparent 60%)`,
          opacity: glow,
        }}
      />

      <div style={{ textAlign: "center", position: "relative" }}>
        <div
          style={{
            width: 92,
            height: 92,
            borderRadius: 28,
            background: C.olive,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            transform: `scale(${logo}) rotate(${interpolate(logo, [0, 1], [-16, 0])}deg)`,
          }}
        >
          <Leaf size={48} />
        </div>

        <h2
          style={{
            fontFamily: display,
            fontSize: 92,
            fontWeight: 600,
            color: C.ink,
            margin: "30px 0 0",
            opacity: price,
            transform: `translateY(${interpolate(price, [0, 1], [50, 0])}px)`,
          }}
        >
          Acesso completo por{" "}
          <em style={{ color: C.olive, fontStyle: "italic" }}>R$ 49,90</em>
          <span style={{ fontFamily: body, fontSize: 42, color: C.inkSoft, fontWeight: 400 }}>/mês</span>
        </h2>

        <div style={{ marginTop: 40, display: "flex", gap: 18, justifyContent: "center" }}>
          {POINTS.map((p, i) => {
            const s = spring({ frame: frame - 34 - i * 6, fps, config: { damping: 18, stiffness: 120 } });
            return (
              <span
                key={p}
                style={{
                  padding: "14px 26px",
                  borderRadius: 999,
                  border: `1px solid ${C.line}`,
                  background: C.card,
                  fontFamily: body,
                  fontSize: 24,
                  color: C.ink,
                  opacity: s,
                  transform: `translateY(${interpolate(s, [0, 1], [26, 0])}px)`,
                }}
              >
                {p}
              </span>
            );
          })}
        </div>

        <p
          style={{
            marginTop: 60,
            fontFamily: body,
            fontSize: 34,
            letterSpacing: 1,
            color: C.oliveDark,
            fontWeight: 700,
            opacity: url,
            transform: `translateY(${interpolate(url, [0, 1], [20, 0])}px)`,
          }}
        >
          nutritivecrm.lovable.app
        </p>
        <div style={{ margin: "22px auto 0", width: interpolate(url, [0, 1], [0, 320]), height: 3, background: C.gold }} />
      </div>
    </AbsoluteFill>
  );
};
