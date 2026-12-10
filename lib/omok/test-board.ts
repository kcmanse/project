import { BOARD_SIZE, createBoard, placeStone, type Board, type Color } from "@/lib/omok/board";

const STONES: Record<string, Color> = { B: "black", W: "white", R: "red" };

// Builds a board from a diagram drawn from the top-left corner.
// B = black, W = white, R = red, anything else = empty.
export function boardFromRows(rows: string[], size: number = BOARD_SIZE): Board {
  let board = createBoard(size);
  rows.forEach((line, row) => {
    [...line].forEach((char, col) => {
      const color = STONES[char];
      if (color) board = placeStone(board, { row, col }, color);
    });
  });
  return board;
}
