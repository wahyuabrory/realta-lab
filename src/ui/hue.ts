import type { CSSProperties } from "react";
import type { Area } from "../engine/quiz";
export const HUE: Record<Area, number> = { FO: 250, PUR: 215, HK: 345, IT: 280, ACC: 90, FB: 50, BQ: 15, NA: 310 };
export const hue = (a?: Area) => ({ "--h": a ? HUE[a] : 80 }) as CSSProperties;
