import { describe, expect, test } from "vitest";

import { boardFromRows } from "@/lib/omok/test-board";
import { createBoard, type Board, type Color, type Point } from "@/lib/omok/board";
import { createMatch, currentSeat, forfeit, playMove, type MatchState } from "@/lib/omok/match";

const at = (row: number, col: number): Point => ({ row, col });

function play(state: MatchState, ...points: Point[]): MatchState {
  return points.reduce((current, point) => {
    const result = playMove(current, point);
    if (!result.ok) throw new Error(`move ${point.row},${point.col} rejected: ${result.reason}`);
    return result.state;
  }, state);
}

function seatIdsInTurnOrder(state: MatchState, moves: number): string[] {
  const ids: string[] = [];
  let current = state;
  for (let i = 0; i < moves; i++) {
    ids.push(currentSeat(current)!.id);
    current = play(current, at(14, i));
  }
  ids.push(currentSeat(current)!.id);
  return ids;
}

describe("대전 준비", () => {
  test("1:1에서 백을 고르면 흑 자리는 엔진 플레이어가 맡는다", () => {
    const match = createMatch("1v1", "white");
    expect(match.seats).toEqual([
      { id: "black", color: "black", number: null, controller: "engine" },
      { id: "white", color: "white", number: null, controller: "human" },
    ]);
  });

  test("1:1:1에서 홍을 고르면 흑과 백은 엔진 플레이어가 맡는다", () => {
    const match = createMatch("1v1v1", "red");
    expect(match.seats.map((seat) => [seat.id, seat.controller])).toEqual([
      ["black", "engine"],
      ["white", "engine"],
      ["red", "human"],
    ]);
  });

  test("2:2에서는 내 팀에 엔진 플레이어 팀원 한 자리가 함께 들어간다", () => {
    const match = createMatch("2v2", "white");
    expect(match.seats).toEqual([
      { id: "black-1", color: "black", number: 1, controller: "engine" },
      { id: "white-1", color: "white", number: 1, controller: "human" },
      { id: "black-2", color: "black", number: 2, controller: "engine" },
      { id: "white-2", color: "white", number: 2, controller: "engine" },
    ]);
  });

  test("판은 15×15 빈 판이고 흑이 먼저 둔다", () => {
    const match = createMatch("1v1v1", "white");
    expect(match.board.size).toBe(15);
    expect(match.board.cells.every((cell) => cell === null)).toBe(true);
    expect(currentSeat(match)?.id).toBe("black");
    expect(match.outcome).toBeNull();
  });
});

describe("차례", () => {
  test("1:1은 흑 → 백 순서로 돈다", () => {
    expect(seatIdsInTurnOrder(createMatch("1v1", "black"), 2)).toEqual([
      "black",
      "white",
      "black",
    ]);
  });

  test("1:1:1은 흑 → 백 → 홍 순서로 돈다", () => {
    expect(seatIdsInTurnOrder(createMatch("1v1v1", "black"), 3)).toEqual([
      "black",
      "white",
      "red",
      "black",
    ]);
  });

  test("2:2는 흑1 → 백1 → 흑2 → 백2 순서로 돈다", () => {
    expect(seatIdsInTurnOrder(createMatch("2v2", "black"), 4)).toEqual([
      "black-1",
      "white-1",
      "black-2",
      "white-2",
      "black-1",
    ]);
  });

  test("2:2에서 같은 팀 두 자리의 돌은 같은 색으로 놓인다", () => {
    const match = play(createMatch("2v2", "black"), at(0, 0), at(1, 0), at(0, 1));
    expect(match.board.cells[0]).toBe("black");
    expect(match.board.cells[1]).toBe("black");
    expect(match.lastMove).toEqual({ point: at(0, 1), seatId: "black-2" });
  });
});

describe("수 거부", () => {
  test("금수 자리에 두면 이유를 돌려주고 차례와 판이 그대로다", () => {
    // Black: (2,4) (3,4) (4,2) (4,3) -> (4,4) is a 3-3.
    const before = play(
      createMatch("1v1", "black"),
      at(2, 4), at(10, 10),
      at(3, 4), at(10, 12),
      at(4, 2), at(12, 10),
      at(4, 3), at(12, 12),
    );
    const result = playMove(before, at(4, 4));
    expect(result).toEqual({ ok: false, reason: "3-3" });
    expect(currentSeat(before)?.id).toBe("black");
  });

  test("이미 돌이 있는 자리에는 둘 수 없다", () => {
    const match = play(createMatch("1v1", "black"), at(7, 7));
    expect(playMove(match, at(7, 7))).toEqual({ ok: false, reason: "occupied" });
  });
});

describe("승부와 순위", () => {
  test("1:1에서 첫 5목으로 판이 끝나고 이긴 쪽이 1위, 진 쪽이 2위다", () => {
    const match = play(
      createMatch("1v1", "black"),
      at(7, 3), at(0, 0),
      at(7, 4), at(0, 2),
      at(7, 5), at(0, 4),
      at(7, 6), at(0, 6),
      at(7, 7),
    );
    expect(match.outcome).toBe("decided");
    expect(match.turn).toBeNull();
    expect(match.ranks).toEqual({ black: 1, white: 2 });
    expect(match.winningLines).toEqual([
      { seatId: "black", line: [at(7, 3), at(7, 4), at(7, 5), at(7, 6), at(7, 7)] },
    ]);
    expect(playMove(match, at(1, 1))).toEqual({ ok: false, reason: "finished" });
  });

  test("장목은 승리가 아니고 다음 차례로 넘어간다", () => {
    const match = play(
      createMatch("1v1", "black"),
      at(7, 0), at(0, 0),
      at(7, 1), at(0, 2),
      at(7, 2), at(0, 4),
      at(7, 4), at(0, 6),
      at(7, 5), at(0, 8),
      at(7, 3),
    );
    expect(match.outcome).toBeNull();
    expect(currentSeat(match)?.id).toBe("white");
  });

  test("2:2에서 흑1과 흑2의 돌이 함께 5목을 만들면 흑 팀 두 자리가 함께 1위다", () => {
    const match = play(
      createMatch("2v2", "white"),
      at(7, 3), at(0, 0), // 흑1, 백1
      at(7, 4), at(2, 0), // 흑2, 백2
      at(7, 5), at(0, 2),
      at(7, 6), at(2, 2),
      at(7, 7), // 흑1 completes the five with 흑2's stones
    );
    expect(match.outcome).toBe("decided");
    expect(match.ranks).toEqual({ "black-1": 1, "black-2": 1, "white-1": 2, "white-2": 2 });
    expect(match.winningLines[0].seatId).toBe("black-1");
  });

  test("1:1:1에서 엔진이 먼저 이기면 1위로 빠지고 돌은 남으며 나와 남은 엔진이 순서대로 계속 둔다", () => {
    const firstWin = play(
      createMatch("1v1v1", "white"),
      at(7, 3), at(0, 0), at(14, 0),
      at(7, 4), at(0, 2), at(14, 2),
      at(7, 5), at(0, 4), at(14, 4),
      at(7, 6),
    );
    expect(firstWin.outcome).toBeNull();
    expect(firstWin.ranks).toEqual({ black: 1 });
    expect(firstWin.board.cells[7 * 15 + 6]).toBe("black");
    expect(currentSeat(firstWin)?.id).toBe("white");

    const afterWhite = play(firstWin, at(1, 0));
    expect(currentSeat(afterWhite)?.id).toBe("red");
    const afterRed = play(afterWhite, at(13, 0));
    expect(currentSeat(afterRed)?.id).toBe("white");
  });

  test("1:1:1에서 내가 1위로 빠져 엔진 플레이어만 남으면 바로 무승부로 끝나고 남은 두 자리가 공동 2위다", () => {
    // Black is the human seat here and makes the first five.
    const match = play(
      createMatch("1v1v1", "black"),
      at(7, 3), at(0, 0), at(14, 0),
      at(7, 4), at(0, 2), at(14, 2),
      at(7, 5), at(0, 4), at(14, 4),
      at(7, 6),
    );
    expect(match.outcome).toBe("draw");
    expect(match.turn).toBeNull();
    expect(match.ranks).toEqual({ black: 1, white: 2, red: 2 });
    expect(match.winningLines.map((entry) => entry.seatId)).toEqual(["black"]);
  });

  test("1:1:1에서 다음 4목을 만든 자리가 2위, 남은 자리가 3위다", () => {
    const match = play(
      createMatch("1v1v1", "white"),
      at(7, 3), at(0, 0), at(14, 0),
      at(7, 4), at(0, 1), at(14, 2),
      at(7, 5), at(0, 2), at(14, 4),
      at(7, 6), // black wins
      at(0, 3), // white makes a four
    );
    expect(match.outcome).toBe("decided");
    expect(match.turn).toBeNull();
    expect(match.ranks).toEqual({ black: 1, white: 2, red: 3 });
    expect(match.winningLines.map((entry) => entry.seatId)).toEqual(["black", "white"]);
  });
});

describe("1:1:1의 4목", () => {
  test("1:1:1은 4목이 승리 조건이고 1:1과 2:2는 5목이다", () => {
    expect(createMatch("1v1v1", "black").winLength).toBe(4);
    expect(createMatch("1v1", "black").winLength).toBe(5);
    expect(createMatch("2v2", "black").winLength).toBe(5);
  });

  test("1:1:1에서 다섯 개 이은 줄은 승리가 아니다", () => {
    const board = boardFromRows(["BB.BB"]);
    const result = play({ ...createMatch("1v1v1", "black"), board }, at(0, 2));
    expect(result.outcome).toBeNull();
    expect(result.ranks).toEqual({});
  });

  test("1:1:1에는 3-3 금수가 없다", () => {
    // Black E3, E4, C5, D5 -> E5 makes two open threes, a 3-3 in 1:1.
    const board = boardFromRows(["", "", "....B", "....B", "..BB"]);
    expect(playMove({ ...createMatch("1v1", "black"), board }, at(4, 4)).ok).toBe(false);
    expect(playMove({ ...createMatch("1v1v1", "black"), board }, at(4, 4)).ok).toBe(true);
  });
});

describe("포기", () => {
  test("1:1에서 포기하면 상대가 1위, 포기한 쪽이 2위로 끝난다", () => {
    const match = forfeit(createMatch("1v1", "black"), "black");
    expect(match.outcome).toBe("forfeit");
    expect(match.turn).toBeNull();
    expect(match.ranks).toEqual({ black: 2, white: 1 });
  });

  test("2:2에서 포기하면 같은 팀이 함께 2위가 된다", () => {
    const match = forfeit(createMatch("2v2", "white"), "white-1");
    expect(match.ranks).toEqual({ "black-1": 1, "black-2": 1, "white-1": 2, "white-2": 2 });
  });

  test("1:1:1에서 포기하면 내가 3위이고 나머지가 1위를 나눈다", () => {
    const match = forfeit(createMatch("1v1v1", "red"), "red");
    expect(match.ranks).toEqual({ black: 1, white: 1, red: 3 });
  });

  test("1:1:1에서 이미 1위가 나온 뒤 포기하면 그 순위는 그대로이고 남은 자리가 2위, 내가 3위다", () => {
    const state: MatchState = { ...createMatch("1v1v1", "red"), ranks: { black: 1 }, turn: 2 };
    const match = forfeit(state, "red");
    expect(match.ranks).toEqual({ black: 1, white: 2, red: 3 });
  });

  test("끝난 판이나 이미 순위가 난 자리는 포기할 수 없다", () => {
    const over = forfeit(createMatch("1v1", "black"), "black");
    expect(forfeit(over, "black")).toBe(over);
  });
});

describe("무승부", () => {
  // A full board with no run longer than two for any color.
  function patternBoard(colors: Color[]): Board {
    const board = createBoard();
    board.cells = board.cells.map((_, index) => {
      const row = Math.floor(index / board.size);
      const col = index % board.size;
      return colors[Math.floor((col + 2 * row) / 2) % colors.length];
    });
    return board;
  }

  test("판이 가득 차면 무승부이고 두 자리가 같은 순위다", () => {
    const board = patternBoard(["black", "white"]);
    board.cells[0] = null;
    const match = { ...createMatch("1v1", "black"), board };
    const result = play(match, at(0, 0));
    expect(result.outcome).toBe("draw");
    expect(result.turn).toBeNull();
    expect(result.ranks).toEqual({ black: 1, white: 1 });
  });

  test("1:1:1에서 1위가 나온 뒤 무승부면 남은 두 자리가 공동 2위다", () => {
    const board = patternBoard(["black", "white", "red"]);
    board.cells[0] = null;
    const match: MatchState = {
      ...createMatch("1v1v1", "white"),
      board,
      ranks: { black: 1 },
      turn: 1,
    };
    const result = play(match, at(0, 0));
    expect(result.outcome).toBe("draw");
    expect(result.ranks).toEqual({ black: 1, white: 2, red: 2 });
  });

  test("1:1:1에서 마지막 빈 칸으로 1위가 나오면 남은 두 자리가 공동 2위로 끝난다", () => {
    const board = patternBoard(["black", "white", "red"]);
    [1, 2, 3].forEach((col) => (board.cells[col] = "black"));
    board.cells[0] = null;
    const result = play({ ...createMatch("1v1v1", "white"), board }, at(0, 0));
    expect(result.outcome).toBe("draw");
    expect(result.ranks).toEqual({ black: 1, white: 2, red: 2 });
  });

  test("다음 차례인 자리가 금수 때문에 둘 곳이 없으면 무승부다", () => {
    // Every cell is black except three empty points a, b, c and white stones
    // between them. For white, each empty point makes two fours (4-4).
    const board = createBoard();
    board.cells = board.cells.map(() => "black");
    const set = (point: Point, cell: Color | null) => {
      board.cells[point.row * board.size + point.col] = cell;
    };
    [at(5, 5), at(5, 9), at(9, 5), at(14, 14)].forEach((point) => set(point, null));
    [at(5, 6), at(5, 7), at(5, 8), at(6, 5), at(7, 5), at(8, 5), at(6, 8), at(7, 7), at(8, 6)]
      .forEach((point) => set(point, "white"));

    const result = play({ ...createMatch("1v1", "black"), board }, at(14, 14));
    expect(result.outcome).toBe("draw");
    expect(result.ranks).toEqual({ black: 1, white: 1 });
  });
});
