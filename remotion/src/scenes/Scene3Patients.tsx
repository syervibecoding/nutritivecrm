import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { AppFrame } from "../components/AppFrame";
import { C, body, display } from "../theme";

const ROWS = [
  { name: "Ana Beatriz Rocha", pack: "Pacote 3 meses", step: "7 dias", status: "Em dia", tone: C.olive },
  { name: "Carla Menezes", pack: "Consulta avulsa", step: "15 dias", status: "Hoje", tone: C.gold },
  { name: "Débora Lins", pack: "Pacote 6 meses", step: "30 dias + Ebook", status: "Em dia", tone: C.olive },
  { name: "Fernanda Alves", pack: "Pacote 3 meses", step: "45 dias", status: "Atrasado", tone: "#C25B3A" },
  { name: "Juliana Prado", pack: "Consulta avulsa", step: "Pós-consulta", status: "Em dia", tone: C.olive },
];

export const Scene3Patients: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 200 }, durationInFrames: 30 });
  const title = interpolate(frame, [2, 22], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ position: "absolute", top: 70, right: 220, textAlign: "right", opacity: title, transform: `translateY(${interpolate(title, [0, 1], [18, 0])}px)` }}>
        <span style={{ fontFamily: display, fontSize: 52, color: C.ink }}>
          Cada paciente com <em style={{ color: C.olive }}>seu próprio ciclo</em>
        </span>
      </div>

      <div style={{ opacity: enter, transform: `translateX(${interpolate(enter, [0, 1], [140, 0])}px) translateY(90px) scale(0.82)` }}>
        <AppFrame activeNav="Pacientes">
          <h2 style={{ fontFamily: display, fontSize: 44, color: C.ink, margin: "0 0 6px" }}>Pacientes</h2>
          <p style={{ fontFamily: body, fontSize: 17, color: C.inkSoft, margin: "0 0 30px" }}>
            48 ativos · follow-up gerado automaticamente
          </p>

          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {ROWS.map((r, i) => {
              const s = spring({ frame: frame - 16 - i * 8, fps, config: { damping: 18, stiffness: 110 } });
              return (
                <div
                  key={r.name}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 20,
                    padding: "20px 24px",
                    borderRadius: 18,
                    background: "#fff",
                    border: `1px solid ${C.line}`,
                    opacity: s,
                    transform: `translateX(${interpolate(s, [0, 1], [70, 0])}px)`,
                  }}
                >
                  <div
                    style={{
                      width: 50,
                      height: 50,
                      borderRadius: 16,
                      background: `${C.sage}55`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontFamily: display,
                      fontSize: 20,
                      color: C.oliveDark,
                    }}
                  >
                    {r.name[0]}
                  </div>
                  <div style={{ flex: 1 }}>
                    <p style={{ margin: 0, fontSize: 20, fontWeight: 700, color: C.ink }}>{r.name}</p>
                    <p style={{ margin: "4px 0 0", fontSize: 15, color: C.inkSoft }}>{r.pack}</p>
                  </div>
                  <span style={{ fontSize: 16, color: C.inkSoft }}>{r.step}</span>
                  <span
                    style={{
                      padding: "8px 16px",
                      borderRadius: 999,
                      fontSize: 14,
                      fontWeight: 700,
                      color: r.tone,
                      background: `${r.tone}1f`,
                      border: `1px solid ${r.tone}33`,
                    }}
                  >
                    {r.status}
                  </span>
                </div>
              );
            })}
          </div>
        </AppFrame>
      </div>
    </AbsoluteFill>
  );
};
