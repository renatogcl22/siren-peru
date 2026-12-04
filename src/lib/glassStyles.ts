import type { CSSProperties } from "react";

export const LIQUID_GLASS_MENU_STYLE: CSSProperties = {
  background:
    "linear-gradient(160deg, rgba(132, 138, 148, 0.78) 0%, rgba(102, 108, 118, 0.72) 52%, rgba(82, 88, 98, 0.8) 100%)",
  backdropFilter: "blur(28px) saturate(165%)",
  WebkitBackdropFilter: "blur(28px) saturate(165%)",
  border: "1px solid rgba(255, 255, 255, 0.5)",
  boxShadow:
    "inset 0 1px 0.5px rgba(255, 255, 255, 0.7), inset 0 -1px 0.5px rgba(255, 255, 255, 0.28), inset 1px 0 0.5px rgba(255, 255, 255, 0.25), 0 22px 46px -10px rgba(15, 23, 42, 0.3), 0 6px 18px -4px rgba(15, 23, 42, 0.16)",
};

export const LIQUID_GLASS_PANEL_STYLE: CSSProperties = {
  background:
    "linear-gradient(155deg, rgba(116, 122, 132, 0.68) 0%, rgba(88, 94, 104, 0.62) 52%, rgba(68, 74, 84, 0.72) 100%)",
  backdropFilter: "blur(32px) saturate(165%)",
  WebkitBackdropFilter: "blur(32px) saturate(165%)",
  border: "1px solid rgba(255, 255, 255, 0.44)",
  boxShadow:
    "inset 0 1px 0.5px rgba(255, 255, 255, 0.62), inset 0 -1px 0.5px rgba(255, 255, 255, 0.24), inset 1px 0 0.5px rgba(255, 255, 255, 0.24), 0 24px 60px -12px rgba(15, 23, 42, 0.36), 0 8px 24px -6px rgba(15, 23, 42, 0.2)",
};

export const LIQUID_GLASS_ITEM_STYLE: CSSProperties = {
  background: "rgba(255, 255, 255, 0.14)",
  border: "1px solid rgba(255, 255, 255, 0.22)",
  boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.28)",
};

export const LIQUID_GLASS_ACTIVE_PILL_STYLE: CSSProperties = {
  background: "rgba(255, 255, 255, 0.28)",
  boxShadow:
    "inset 0 1px 0.5px rgba(255, 255, 255, 0.48), inset 0 -1px 0.5px rgba(255, 255, 255, 0.16)",
};

export const LIQUID_GLASS_BTN_STYLE: CSSProperties = {
  background:
    "linear-gradient(160deg, rgba(255, 255, 255, 0.28) 0%, rgba(255, 255, 255, 0.1) 50%, rgba(255, 255, 255, 0.2) 100%)",
  backdropFilter: "blur(18px) saturate(160%)",
  WebkitBackdropFilter: "blur(18px) saturate(160%)",
  border: "1px solid rgba(255, 255, 255, 0.48)",
  boxShadow:
    "inset 0 1.5px 1px rgba(255, 255, 255, 0.72), inset 0 -1.5px 1px rgba(255, 255, 255, 0.35), 0 4px 14px rgba(0, 0, 0, 0.16)",
};
