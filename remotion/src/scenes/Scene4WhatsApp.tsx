import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { C, body, display } from "../theme";

const MESSAGE =
  "Oi, Carla! Faz 15 dias da nossa consulta 🌿 Como você está se sentindo com o plano? Me conta se apareceu alguma dúvida que eu já te ajudo por aqui!";

const STEPS = ["Pós-consulta", "7 dias", "15 dias", "30 dias + Ebook", "45 dias", "60 dias"];

export const Scene4WhatsApp: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const title = interpolate(frame, [2, 22], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const phone = spring({ frame: frame - 6, fps, config: { damping: 18, stiffness: 90 } });
  const chars = Math.round(interpolate(frame, [34, 118], [0, MESSAGE.length], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  const float = Math.sin(frame / 30) * 8;

  return (
    <AbsoluteFill style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 130 }}>
      {/* left: cycle steps */}
      <div style={{ width: 620 }}>
        <span
          style={{
            fontFamily: display,
            fontSize: 54,
            lineHeight: 1.15,
            color: C.ink,
            display: "block",
            opacity: title,
            transform: `translateY(${interpolate(title, [0, 1], [22, 0])}px)`,
          }}
        >
          Mensagem certa,<br />
          <em style={{ color: C.olive }}>na hora certa.</em>
        </span>

        <div style={{ marginTop: 40, display: "flex", flexDirection: "column", gap: 14 }}>
          {STEPS.map((s, i) => {
            const sp = spring({ frame: frame - 24 - i * 7, fps, config: { damping: 18, stiffness: 120 } });
            const active = i === 2;
            return (
              <div
                key={s}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 18,
                  padding: "16px 22px",
                  borderRadius: 16,
                  background: active ? C.olive : C.card,
                  border: `1px solid ${active ? C.olive : C.line}`,
                  fontFamily: body,
                  fontSize: 22,
                  fontWeight: active ? 700 : 500,
                  color: active ? "#fff" : C.inkSoft,
                  opacity: sp,
                  transform: `translateX(${interpolate(sp, [0, 1], [-50, 0])}px)`,
                }}
              >
                <div
                  style={{
                    width: 12,
                    height: 12,
                    borderRadius: 999,
                    background: active ? C.gold : C.sage,
                  }}
                />
                {s}
              </div>
            );
          })}
        </div>
      </div>

      {/* right: phone */}
      <div
        style={{
          width: 470,
          height: 900,
          borderRadius: 52,
          background: "#12160E",
          padding: 14,
          boxShadow: "0 40px 90px -30px rgba(42,51,32,0.5)",
          opacity: phone,
          transform: `translateY(${interpolate(phone, [0, 1], [120, 0]) + float}px) rotate(${interpolate(phone, [0, 1], [4, 0])}deg)`,
        }}
      >
        <div style={{ width: "100%", height: "100%", borderRadius: 40, background: "#E9E4DA", overflow: "hidden", display: "flex", flexDirection: "column" }}>
          <div style={{ background: "#075E54", padding: "26px 22px 20px", display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 44, height: 44, borderRadius: 999, background: "#ffffff33", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontFamily: display, fontSize: 18 }}>
              C
            </div>
            <div>
              <p style={{ margin: 0, color: "#fff", fontFamily: body, fontSize: 19, fontWeight: 700 }}>Carla Menezes</p>
              <p style={{ margin: 0, color: "#ffffffaa", fontFamily: body, fontSize: 14 }}>online</p>
            </div>
          </div>

          <div style={{ flex: 1, padding: 20, display: "flex", flexDirection: "column", justifyContent: "flex-end", gap: 14 }}>
            <div style={{ alignSelf: "flex-start", maxWidth: "80%", background: "#fff", borderRadius: "16px 16px 16px 4px", padding: "14px 16px", fontFamily: body, fontSize: 17, color: "#25352A" }}>
              Oi! Tudo ótimo, seguindo o plano 😊
            </div>
            <div
              style={{
                alignSelf: "flex-end",
                maxWidth: "86%",
                background: "#DCF8C6",
                borderRadius: "16px 16px 4px 16px",
                padding: "16px 18px",
                fontFamily: body,
                fontSize: 18,
                lineHeight: 1.45,
                color: "#1F2C18",
              }}
            >
              {MESSAGE.slice(0, chars)}
              {chars < MESSAGE.length && frame % 20 < 10 ? "|" : ""}
            </div>
          </div>

          <div style={{ padding: 18, background: "#E9E4DA", display: "flex", gap: 12, alignItems: "center" }}>
            <div style={{ flex: 1, height: 48, borderRadius: 999, background: "#fff" }} />
            <div style={{ width: 48, height: 48, borderRadius: 999, background: "#25D366" }} />
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
