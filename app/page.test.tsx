import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import Home from "@/app/page";
import { ENGINE_DELAY_MS } from "@/lib/omok/engine";

const board = () => screen.getByRole("group", { name: "오목판" });
const stones = () => board().querySelectorAll("[data-stone]");

function choose(group: string, option: string) {
  fireEvent.click(within(screen.getByRole("group", { name: group })).getByRole("button", { name: option }));
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("대전 준비 화면", () => {
  test("1:1과 2:2는 흑/백, 1:1:1은 흑/백/홍 중에서 내 색을 고른다", () => {
    render(<Home />);
    const colors = () =>
      within(screen.getByRole("group", { name: "내 색" }))
        .getAllByRole("button")
        .map((button) => button.textContent);

    expect(colors()).toEqual(["흑", "백"]);
    choose("대전 방식", "1:1:1");
    expect(colors()).toEqual(["흑", "백", "홍"]);
    choose("대전 방식", "2:2");
    expect(colors()).toEqual(["흑", "백"]);
  });

  test("2:2로 시작하면 내 자리를 뺀 세 자리가 엔진 플레이어이고 내 팀에 팀원이 있다", () => {
    render(<Home />);
    choose("대전 방식", "2:2");
    choose("내 색", "백");
    fireEvent.click(screen.getByRole("button", { name: "대국 시작" }));

    const seats = within(screen.getByRole("list", { name: "자리" })).getAllByRole("listitem");
    expect(seats.map((seat) => seat.textContent)).toEqual([
      expect.stringMatching(/흑1.*엔진 플레이어/),
      expect.stringMatching(/백1.*나/),
      expect.stringMatching(/흑2.*엔진 플레이어/),
      expect.stringMatching(/백2.*엔진 플레이어/),
    ]);
  });
});

describe("대국 화면", () => {
  test("엔진 차례에는 판을 누를 수 없고, 잠깐 멈춘 뒤 엔진이 둔 다음 내 차례가 된다", () => {
    render(<Home />);
    choose("내 색", "백");
    fireEvent.click(screen.getByRole("button", { name: "대국 시작" }));

    expect(screen.getByText("흑 차례")).toBeInTheDocument();
    expect(screen.getByText(/엔진 플레이어가 두는 중/)).toBeInTheDocument();
    fireEvent.click(within(board()).getByRole("button", { name: "A1 빈 자리" }));
    expect(stones()).toHaveLength(0);

    act(() => vi.advanceTimersByTime(ENGINE_DELAY_MS - 1));
    expect(stones()).toHaveLength(0);
    act(() => vi.advanceTimersByTime(1));
    expect(stones()).toHaveLength(1);
    expect(screen.getByText("백 차례")).toBeInTheDocument();
    expect(screen.getByText(/내 차례입니다/)).toBeInTheDocument();
    expect(board().querySelector("[data-last-move]")).not.toBeNull();

    fireEvent.click(within(board()).getByRole("button", { name: "A1 빈 자리" }));
    expect(stones()).toHaveLength(2);
    expect(within(board()).getByRole("button", { name: "A1 백 돌, 마지막 수" })).toBeDisabled();
  });
});
