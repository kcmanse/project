import { describe, expect, test } from "vitest";

import { evaluateMove, legalMoves, type Point } from "@/lib/omok/board";
import { boardFromRows } from "@/lib/omok/test-board";

// Diagrams are drawn from the top-left corner of the 15×15 board.
// B = black, W = white, R = red, . = empty.
const at = (row: number, col: number): Point => ({ row, col });

describe("5목과 장목", () => {
  test("정확히 다섯 개를 이으면 5목이고 그 줄을 돌려준다", () => {
    const board = boardFromRows([".", ".BBBB"]);
    const verdict = evaluateMove(board, at(1, 5), "black");
    expect(verdict).toEqual({
      kind: "five",
      line: [at(1, 1), at(1, 2), at(1, 3), at(1, 4), at(1, 5)],
    });
  });

  test("대각선 5목도 인정한다", () => {
    const board = boardFromRows(["W", ".W", "..W", "...W"]);
    expect(evaluateMove(board, at(4, 4), "white").kind).toBe("five");
  });

  test("여섯 개 이상 이어지는 장목은 승리가 아니지만 둘 수 있다", () => {
    const board = boardFromRows(["BBB.BB"]);
    expect(evaluateMove(board, at(0, 3), "black")).toEqual({ kind: "normal" });
  });

  test("다른 색 돌은 5목에 섞이지 않는다", () => {
    const board = boardFromRows(["BBRB."]);
    expect(evaluateMove(board, at(0, 4), "black").kind).toBe("normal");
  });

  test("5목이 되는 수는 3-3을 함께 만들어도 승리다", () => {
    // Without the row stones, (2,2) is a 3-3 (column and diagonal).
    const threeThree = boardFromRows([".......", ".B.....", ".......", "..BB...", "..B...."]);
    expect(evaluateMove(threeThree, at(2, 2), "black")).toEqual({
      kind: "forbidden",
      rule: "3-3",
    });
    const withRow = boardFromRows([".......", ".B.....", "BB.BB..", "..BB...", "..B...."]);
    expect(evaluateMove(withRow, at(2, 2), "black").kind).toBe("five");
  });

  test("이미 돌이 있는 자리는 둘 수 없다", () => {
    const board = boardFromRows(["W"]);
    expect(evaluateMove(board, at(0, 0), "black")).toEqual({ kind: "occupied" });
  });
});

describe("4-4 금수", () => {
  test("가로와 세로에 4가 동시에 생기면 4-4 금지다", () => {
    const board = boardFromRows([
      "....B",
      "....B",
      "....B",
      ".BBB.",
    ]);
    expect(evaluateMove(board, at(3, 4), "black")).toEqual({
      kind: "forbidden",
      rule: "4-4",
    });
  });

  test("한 줄 안에서 4가 둘 생겨도 4-4 금지다", () => {
    // B.B(B)B.B : both B.BBB and BBB.B are fours.
    const board = boardFromRows(["B.B.B.B"]);
    expect(evaluateMove(board, at(0, 3), "white")).toEqual({ kind: "normal" });
    expect(evaluateMove(board, at(0, 3), "black")).toEqual({
      kind: "forbidden",
      rule: "4-4",
    });
  });

  test("열린 4 하나는 4가 하나일 뿐이므로 둘 수 있다", () => {
    const board = boardFromRows([".", ".BB.B."]);
    expect(evaluateMove(board, at(1, 3), "black")).toEqual({ kind: "normal" });
  });

  test("4와 열린 3이 함께 생기는 4-3은 둘 수 있다", () => {
    const board = boardFromRows([
      ".....",
      "....R",
      "....R",
      "....R",
      ".RR..",
      ".....",
    ]);
    expect(evaluateMove(board, at(4, 4), "red")).toEqual({ kind: "normal" });
  });

  test("양쪽이 막혀 5가 될 수 없는 줄은 4로 치지 않는다", () => {
    // Column 4 is a four; row 4 is W B B B (B) W and can never become five.
    const board = boardFromRows(["....W", "....B", "....B", "....B", "WBBB.W"]);
    expect(evaluateMove(board, at(4, 4), "black")).toEqual({ kind: "normal" });
  });

  test("채우면 장목이 되는 자리뿐인 줄은 4로 치지 않는다", () => {
    // Column 5 is a four. Row 4 is B B . B B (B) W: filling col 2 makes six.
    const board = boardFromRows(["", ".....B", ".....B", ".....B", "BB.BB.W"]);
    expect(evaluateMove(board, { row: 4, col: 5 }, "black")).toEqual({ kind: "normal" });
  });
});

describe("3-3 금수와 열린 3의 경계", () => {
  test("열린 3이 가로와 세로로 동시에 생기면 3-3 금지다", () => {
    const board = boardFromRows([
      ".......",
      ".......",
      "....B..",
      "....B..",
      "..BB...",
      ".......",
      ".......",
    ]);
    expect(evaluateMove(board, at(4, 4), "black")).toEqual({
      kind: "forbidden",
      rule: "3-3",
    });
  });

  test("모든 색에 금지다: 홍도 3-3을 둘 수 없다", () => {
    const board = boardFromRows([
      ".......",
      ".......",
      "....R..",
      "....R..",
      "..RR...",
      ".......",
    ]);
    expect(evaluateMove(board, at(4, 4), "red")).toEqual({
      kind: "forbidden",
      rule: "3-3",
    });
  });

  test("띈 3(B.BB)도 열린 3으로 친다", () => {
    const board = boardFromRows([
      ".......",
      ".......",
      "....B..",
      "....B..",
      ".B.B...",
      ".......",
      ".......",
    ]);
    expect(evaluateMove(board, at(4, 4), "black")).toEqual({
      kind: "forbidden",
      rule: "3-3",
    });
  });

  test("한쪽이 상대 돌로 막힌 3은 열린 3이 아니므로 둘 수 있다", () => {
    const board = boardFromRows([
      ".......",
      ".......",
      "....B..",
      "....B..",
      ".WBB...",
      ".......",
      ".......",
    ]);
    expect(evaluateMove(board, at(4, 4), "black")).toEqual({ kind: "normal" });
  });

  test("판 가장자리에 붙은 3은 열린 3이 아니므로 둘 수 있다", () => {
    // Row 1 is B B (B) against the left edge; column 2 is an open three.
    const board = boardFromRows([".......", "BB.....", "..B....", "..B...."]);
    expect(evaluateMove(board, at(1, 2), "black")).toEqual({ kind: "normal" });
  });

  test("상대 돌 때문에 열린 4를 만들 칸이 없는 띈 3은 열린 3이 아니다", () => {
    // Column 5 is an open three in both boards.
    // Row 4: W . B B . (B) . . W leaves room for . B B B B . -> open three.
    const open = boardFromRows(["", "", ".....B", ".....B", "W.BB....W"]);
    expect(evaluateMove(open, at(4, 5), "black")).toEqual({
      kind: "forbidden",
      rule: "3-3",
    });
    // Row 4: W . B B . (B) W has no room for a straight four.
    const blocked = boardFromRows(["", "", ".....B", ".....B", "W.BB..W"]);
    expect(evaluateMove(blocked, at(4, 5), "black")).toEqual({ kind: "normal" });
  });

  test("열린 4로 키우면 장목이 되는 3은 열린 3이 아니다", () => {
    // Column 5 is an open three in both boards.
    // Row 4: . . . B B (B) . W -> . B B B B . fits at cols 2-5 -> open three.
    const open = boardFromRows(["", "", ".....B", ".....B", "...BB..W"]);
    expect(evaluateMove(open, at(4, 5), "black")).toEqual({
      kind: "forbidden",
      rule: "3-3",
    });
    // Row 4: B . . B B (B) . W -> the only four, cols 2-5, would make six
    // when filled at col 1, so it is not a straight four.
    const overline = boardFromRows(["", "", ".....B", ".....B", "B..BB..W"]);
    expect(evaluateMove(overline, at(4, 5), "black")).toEqual({ kind: "normal" });
  });

  test("열린 3 하나만 생기면 둘 수 있다", () => {
    const board = boardFromRows([".......", ".......", "..BB..."]);
    expect(evaluateMove(board, at(2, 4), "black")).toEqual({ kind: "normal" });
  });
});

describe("둘 수 있는 자리", () => {
  test("빈 자리 중 금수가 아닌 자리만 고른다", () => {
    const board = boardFromRows([
      ".......",
      ".......",
      "....B..",
      "....B..",
      "..BB...",
    ]);
    const moves = legalMoves(board, "black");
    expect(moves).not.toContainEqual(at(4, 4));
    expect(moves).not.toContainEqual(at(2, 4));
    expect(moves).toContainEqual(at(0, 0));
    // The same point is fine for another color.
    expect(legalMoves(board, "white")).toContainEqual(at(4, 4));
  });
});
