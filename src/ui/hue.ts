import type { CSSProperties } from "react";
import type { Area } from "../engine/quiz";
export const HUE: Record<Area, number> = { FO: 250, PUR: 205, HK: 160, IT: 130, ACC: 90, FB: 50, BQ: 0, NA: 300 };
export const hue = (a?: Area) => ({ "--h": a ? HUE[a] : 80 }) as CSSProperties;
