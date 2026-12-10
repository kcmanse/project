import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { OmokGame } from "@/components/omok/omok-game";
import { ENGINE_DELAY_MS } from "@/lib/omok/engine";

// The engine is replaced by one that plays along the bottom row, so the
// human's shape in the top-left stays untouched.
vi.mock("@/lib/omok/engine", async (importOriginal) => {
  let col = 0;
  return {
    ...(await importOriginal<typeof import("@/lib/omok/engine")>()),
    chooseEngineMove: () => ({ point: { row: 14, col: col++ }, kind: "plan" }),
  };
});

const board = () => screen.getByRole("group", { name: "오목판" });
const point = (name: string) =>
  within(board()).getByRole("button", { name: new RegExp(`^${name} `) });

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

function playHuman(name: string) {
  fireEvent.click(point(name));
  act(() => vi.advanceTimersByTime(ENGINE_DELAY_MS));
}

test("금수 자리에 두려고 하면 돌이 놓이지 않고 이유가 보이며 내 차례가 유지된다", () => {
  render(<OmokGame />);
  fireEvent.click(screen.getByRole("button", { name: "대국 시작" }));

  // Black at E3, E4, C5, D5 -> E5 makes two open threes.
  ["E3", "E4", "C5", "D5"].forEach(playHuman);
  const stonesBefore = board().querySelectorAll("[data-stone]").length;

  fireEvent.click(point("E5"));

  expect(screen.getByRole("alert")).toHaveTextContent("3-3 금지");
  expect(point("E5")).toHaveAccessibleName("E5 빈 자리");
  expect(board().querySelectorAll("[data-stone]")).toHaveLength(stonesBefore);
  expect(screen.getByText(/내 차례입니다/)).toBeInTheDocument();

  // A legal move afterwards clears the reason.
  fireEvent.click(point("A1"));
  expect(screen.queryByText("3-3 금지")).toBeNull();
});

test("포기하기는 한 번 더 확인한 뒤 판을 끝내고 결과를 보여 준다", () => {
  render(<OmokGame />);
  fireEvent.click(screen.getByRole("button", { name: "대국 시작" }));

  // Asking again keeps playing.
  fireEvent.click(screen.getByRole("button", { name: "포기하기" }));
  fireEvent.click(screen.getByRole("button", { name: "계속 두기" }));
  expect(screen.getByRole("button", { name: "포기하기" })).toBeInTheDocument();
  expect(screen.queryByText("포기했습니다")).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: "포기하기" }));
  fireEvent.click(screen.getByRole("button", { name: "포기 확정" }));

  expect(screen.getByText("포기했습니다")).toBeInTheDocument();
  expect(screen.getByText("나는 2위입니다.")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "포기하기" })).toBeNull();
  expect(screen.getByText("대국이 끝났습니다.")).toBeInTheDocument();

  // The engine no longer plays once the match is over.
  const stones = board().querySelectorAll("[data-stone]").length;
  act(() => vi.advanceTimersByTime(ENGINE_DELAY_MS * 3));
  expect(board().querySelectorAll("[data-stone]")).toHaveLength(stones);
});

test("진행 순서가 인원 수만큼 순서대로 나열되고 차례인 자리만 강조된다", () => {
  render(<OmokGame />);
  fireEvent.click(screen.getByRole("button", { name: "대국 시작" }));

  const order = () => within(screen.getByRole("list", { name: "진행 순서" })).getAllByRole("listitem");
  const chips = () => order().filter((item) => item.getAttribute("aria-hidden") === null);
  expect(chips().map((item) => item.textContent)).toEqual(["흑나", "백"]);
  expect(chips()[0]).toHaveAttribute("aria-current", "step");
  expect(chips()[1]).not.toHaveAttribute("aria-current");

  // Right after my move the engine seat is up.
  fireEvent.click(point("A1"));
  expect(chips()[1]).toHaveAttribute("aria-current", "step");
  expect(chips()[0]).not.toHaveAttribute("aria-current");
});
