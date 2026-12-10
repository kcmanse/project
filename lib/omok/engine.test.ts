import { describe, expect, test } from "vitest";

import { evaluateMove, isLegalMove, type Point } from "@/lib/omok/board";
import { chooseEngineMove } from "@/lib/omok/engine";
import { createMatch, currentSeat, playMove, type MatchState, type Mode } from "@/lib/omok/match";
import { boardFromRows } from "@/lib/omok/test-board";

const at = (row: number, col: number): Point => ({ row, col });
// The first draw decides whether this turn is a wild one.
const steady = () => 0.999;
const wild = (pick: number) => {
  let calls = 0;
  return () => (calls++ === 0 ? 0 : pick);
};

function withBoard(mode: Mode, rows: string[], turn: number): MatchState {
  return { ...createMatch(mode, "black"), board: boardFromRows(rows), turn };
}

// Small deterministic PRNG so simulated matches are repeatable.
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function simulate(mode: Mode, random: () => number) {
  let state = createMatch(mode, "black");
  const kinds: string[] = [];
  while (state.outcome === null) {
    const seat = currentSeat(state)!;
    const move = chooseEngineMove(state, random);
    expect(isLegalMove(state.board, move.point, seat.color, state.winLength)).toBe(true);
    const result = playMove(state, move.point);
    if (!result.ok) throw new Error(`engine move rejected: ${result.reason}`);
    kinds.push(move.kind);
    state = result.state;
  }
  return { state, kinds };
}

describe("기본 대응", () => {
  test("바로 5목을 만들 수 있으면 그 자리에 둔다", () => {
    // White (engine, turn 1) has four in row 3; black threatens nothing.
    const state = withBoard("1v1", ["", "", "B.B", "BWWWW", "", "B"], 1);
    expect(chooseEngineMove(state, steady)).toEqual({ point: at(3, 5), kind: "five" });
  });

  test("상대가 다음 수에 5목을 만들 자리가 있으면 막는다", () => {
    // Black threatens (7,7); white has nothing better.
    const state = withBoard("1v1", ["", "", "", "", "", "", "W", "..WBBBB", "W"], 1);
    expect(chooseEngineMove(state, steady)).toEqual({ point: at(7, 7), kind: "block" });
  });

  test("이길 수 있으면 막기보다 이기는 수를 둔다", () => {
    const state = withBoard("1v1", ["WWWW", "", "", "", "", "", "", "...BBBB"], 1);
    expect(chooseEngineMove(state, steady)).toEqual({ point: at(0, 4), kind: "five" });
  });

  test("1:1:1에서는 차례에 남은 모든 상대 색의 4목을 막는다", () => {
    // Red (turn 2) must stop white's four even though black is also present.
    const state = withBoard("1v1v1", ["", "", "B..B", "", "", ".WWW", "", "R"], 2);
    const move = chooseEngineMove(state, steady);
    expect(move.kind).toBe("block");
    expect([at(5, 0), at(5, 4)]).toContainEqual(move.point);
  });

  test("이미 1위로 빠진 색의 줄은 막지 않는다", () => {
    const state: MatchState = {
      ...withBoard("1v1v1", ["", "", "", "", "", ".WWW.", "", "", "", "RR"], 2),
      ranks: { white: 1 },
    };
    expect(chooseEngineMove(state, steady).kind).not.toBe("block");
  });

  test("2:2에서 엔진 팀원은 같은 팀 다른 자리의 돌까지 이어 5목을 만든다", () => {
    // Black stones were placed by 흑1 and 흑2; 흑2 (turn 2) completes them.
    const state = withBoard("2v2", ["", "", "", "", ".BBBB", "", "WW.W"], 2);
    expect(currentSeat(state)?.id).toBe("black-2");
    const move = chooseEngineMove(state, steady);
    expect(move.kind).toBe("five");
    expect(evaluateMove(state.board, move.point, "black").kind).toBe("five");
  });

  test("상대의 5목 자리가 내게 금수면 그 자리에 두지 않는다", () => {
    // (4,4) completes white's column four, but for black it is a 3-3
    // (row 4 and the diagonal toward (6,6)).
    const state = withBoard(
      "1v1",
      ["....W", "....W", "....W", "....W", "..BB.", ".....B", "......B"],
      0,
    );
    expect(evaluateMove(state.board, at(4, 4), "white").kind).toBe("five");
    expect(evaluateMove(state.board, at(4, 4), "black").kind).toBe("forbidden");
    const move = chooseEngineMove(state, steady);
    expect(move.point).not.toEqual(at(4, 4));
    expect(isLegalMove(state.board, move.point, "black")).toBe(true);
  });
});

describe("엉뚱한 수", () => {
  test("엉뚱한 수를 두는 차례에는 정석적인 수가 아닌 빈 교차점에 금수 없이 둔다", () => {
    const state = withBoard("1v1", ["", "", "", "", "", "", "W", "..WBBBB", "W"], 1);
    const picks = Array.from({ length: 300 }, (_, i) => i / 300);
    for (const pick of picks) {
      const move = chooseEngineMove(state, wild(pick));
      expect(move.kind).toBe("wild");
      expect(move.point).not.toEqual(at(7, 7));
      expect(isLegalMove(state.board, move.point, "white")).toBe(true);
    }
  });

  test("같은 설정으로 여러 판을 두면 엉뚱한 수가 나오는 판이 있고, 판은 끝까지 진행된다", () => {
    const modes: Mode[] = ["1v1", "1v1v1", "2v2"];
    for (const mode of modes) {
      const games = [1, 2, 3, 4].map((seed) => simulate(mode, seeded(seed)));
      expect(games.some((game) => game.kinds.includes("wild"))).toBe(true);
      for (const game of games) {
        expect(game.state.outcome).not.toBeNull();
        expect(Object.keys(game.state.ranks)).toHaveLength(game.state.seats.length);
      }
    }
  }, 60_000);
});
