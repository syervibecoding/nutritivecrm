import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { C, body, display } from "../theme";
import { Leaf } from "../components/Background";

const WORDS = ["Nutritive", "CRM"];

export const Scene1Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const badge = spring({ frame, fps, config: { damping: 14, stiffness: 120 } });
  const line = interpolate(frame, [42, 78], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const sub = interpolate(frame, [56, 84], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const float = Math.sin(frame / 26) * 6;

  return (
    <AbsoluteFill style={{ justifyContent: "center", paddingLeft: 190 }}>
      <div style={{ transform: `translateY(${float}px)` }}>
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 16,
            transform: `scale(${interpolate(badge, [0, 1], [0.6, 1])}) rotate(${interpolate(badge, [0, 1], [-14, 0])}deg)`,
            opacity: badge,
          }}
        >
          <div style={{ width: 76, height: 76, borderRadius: 24, background: C.olive, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Leaf size={40} />
          </div>
          <span style={{ fontFamily: body, fontSize: 20, letterSpacing: 4, textTransform: "uppercase", color: C.inkSoft }}>
            para nutricionistas
          </span>
        </div>

        <div style={{ marginTop: 34, display: "flex", gap: 26, alignItems: "baseline" }}>
          {WORDS.map((w, i) => {
            const s = spring({ frame: frame - 12 - i * 8, fps, config: { damping: 16, stiffness: 90 } });
            return (
              <span
                key={w}
                style={{
                  fontFamily: display,
                  fontSize: 148,
                  lineHeight: 1,
                  fontWeight: i === 0 ? 600 : 400,
                  fontStyle: i === 1 ? "italic" : "normal",
                  color: i === 1 ? C.olive : C.ink,
                  display: "inline-block",
                  opacity: s,
                  filter: `blur(${interpolate(s, [0, 1], [14, 0])}px)`,
                  transform: `translateY(${interpolate(s, [0, 1], [70, 0])}px)`,
                }}
              >
                {w}
              </span>
            );
          })}
        </div>

        <div style={{ marginTop: 30, width: 620, height: 2, background: C.line, overflow: "hidden" }}>
          <div style={{ width: `${line * 100}%`, height: "100%", background: C.gold }} />
        </div>

        <p
          style={{
            marginTop: 26,
            fontFamily: body,
            fontSize: 34,
            color: C.inkSoft,
            maxWidth: 780,
            opacity: sub,
            transform: `translateY(${interpolate(sub, [0, 1], [24, 0])}px)`,
          }}
        >
          O acompanhamento pós-consulta que fideliza pacientes — no automático.
        </p>
      </div>
    </AbsoluteFill>
  );
};
