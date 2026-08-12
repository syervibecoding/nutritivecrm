import { ReactNode } from "react";
import { C, body, display, shadow } from "../theme";
import { Leaf } from "./Background";

const NAV = ["Painel", "Agenda", "Pacientes", "Pacotes", "Mensagens"];

export const AppFrame: React.FC<{
  children: ReactNode;
  activeNav?: string;
  style?: React.CSSProperties;
}> = ({ children, activeNav = "Painel", style }) => (
  <div
    style={{
      width: 1440,
      height: 820,
      borderRadius: 22,
      overflow: "hidden",
      background: C.card,
      boxShadow: shadow,
      border: `1px solid ${C.line}`,
      display: "flex",
      fontFamily: body,
      ...style,
    }}
  >
    {/* sidebar */}
    <div style={{ width: 268, background: "#F6F8EF", borderRight: `1px solid ${C.line}`, padding: 26 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{ width: 38, height: 38, borderRadius: 12, background: C.olive, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Leaf size={20} />
        </div>
        <span style={{ fontFamily: display, fontSize: 21, color: C.ink, fontWeight: 600 }}>Nutritive</span>
      </div>
      <div style={{ marginTop: 34, display: "flex", flexDirection: "column", gap: 8 }}>
        {NAV.map((n) => {
          const active = n === activeNav;
          return (
            <div
              key={n}
              style={{
                padding: "12px 16px",
                borderRadius: 14,
                fontSize: 16,
                fontWeight: active ? 700 : 500,
                color: active ? "#fff" : C.inkSoft,
                background: active ? C.olive : "transparent",
              }}
            >
              {n}
            </div>
          );
        })}
      </div>
    </div>
    {/* content */}
    <div style={{ flex: 1, padding: "38px 44px" }}>{children}</div>
  </div>
);
