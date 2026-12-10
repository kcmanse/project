import type { Color } from "@/lib/omok/board";
import type { Mode, Seat } from "@/lib/omok/match";

export const MODE_LABEL: Record<Mode, string> = {
  "1v1": "1:1",
  "1v1v1": "1:1:1",
  "2v2": "2:2",
};

export const COLOR_LABEL: Record<Color, string> = {
  black: "흑",
  white: "백",
  red: "홍",
};

// 흑, 백, 홍 — or 흑1, 백2 when a 2:2 team shares the color.
export function seatLabel(seat: Seat): string {
  return `${COLOR_LABEL[seat.color]}${seat.number ?? ""}`;
}

export function controllerLabel(seat: Seat): string {
  return seat.controller === "human" ? "나" : "엔진 플레이어";
}
