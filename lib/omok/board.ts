export type Color = "black" | "white" | "red";
export type Cell = Color | null;
export type Point = { row: number; col: number };
export type Board = { size: number; cells: Cell[] };

// Temporary board size; PRODUCT.md defers the real value.
export const BOARD_SIZE = 15;

// Stones in a row that win a match: exactly this many. Forbidden moves
// (3-3, 4-4) are defined for the standard length only.
export const WIN_LENGTH = 5;

export type MoveVerdict =
  | { kind: "occupied" }
  | { kind: "forbidden"; rule: "3-3" | "4-4" }
  | { kind: "five"; line: Point[] }
  | { kind: "normal" };

export function createBoard(size: number = BOARD_SIZE): Board {
  return { size, cells: Array<Cell>(size * size).fill(null) };
}

export function cellAt(board: Board, point: Point): Cell | undefined {
  if (!isOnBoard(board, point)) return undefined;
  return board.cells[point.row * board.size + point.col];
}

export function isOnBoard(board: Board, { row, col }: Point): boolean {
  return row >= 0 && col >= 0 && row < board.size && col < board.size;
}

export function placeStone(board: Board, point: Point, color: Color): Board {
  const cells = board.cells.slice();
  cells[point.row * board.size + point.col] = color;
  return { size: board.size, cells };
}

export function emptyPoints(board: Board): Point[] {
  const points: Point[] = [];
  board.cells.forEach((cell, index) => {
    if (cell === null) {
      points.push({ row: Math.floor(index / board.size), col: index % board.size });
    }
  });
  return points;
}

export function isBoardFull(board: Board): boolean {
  return board.cells.every((cell) => cell !== null);
}

const DIRECTIONS: ReadonlyArray<readonly [number, number]> = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
];

// A line is read relative to the move: index REACH is the move itself.
const REACH = 6;
type LineCell = "S" | "E" | "X"; // own stone, empty, blocked (other color or edge)

function readLine(
  board: Board,
  point: Point,
  [dr, dc]: readonly [number, number],
  color: Color,
): LineCell[] {
  const line: LineCell[] = [];
  for (let offset = -REACH; offset <= REACH; offset++) {
    if (offset === 0) {
      line.push("S");
      continue;
    }
    const cell = cellAt(board, { row: point.row + dr * offset, col: point.col + dc * offset });
    line.push(cell === undefined ? "X" : cell === null ? "E" : cell === color ? "S" : "X");
  }
  return line;
}

function runAround(line: LineCell[], index: number): [number, number] {
  let start = index;
  let end = index;
  while (line[start - 1] === "S") start--;
  while (line[end + 1] === "S") end++;
  return [start, end];
}

function makesExactFive(line: LineCell[], index: number): boolean {
  const [start, end] = runAround(line, index);
  return end - start + 1 === 5;
}

// Number of distinct fours through the move in this line. A four is a set of
// four own stones that one more stone turns into exactly five; an open four
// (two completion points over the same four stones) still counts once.
function countFours(line: LineCell[]): number {
  const stoneSets = new Set<string>();
  for (let start = REACH - 4; start <= REACH; start++) {
    const window = line.slice(start, start + 5);
    const empties = window.flatMap((cell, i) => (cell === "E" ? [start + i] : []));
    const stones = window.flatMap((cell, i) => (cell === "S" ? [start + i] : []));
    if (stones.length !== 4 || empties.length !== 1) continue;
    const filled = line.slice();
    filled[empties[0]] = "S";
    if (!makesExactFive(filled, empties[0])) continue;
    stoneSets.add(stones.join(","));
  }
  return stoneSets.size;
}

// _SSSS_ through the move where filling either end makes exactly five.
function hasStraightFour(line: LineCell[]): boolean {
  for (let start = REACH - 4; start <= REACH - 1; start++) {
    const left = start;
    const right = start + 5;
    if (line[left] !== "E" || line[right] !== "E") continue;
    if (!line.slice(left + 1, right).every((cell) => cell === "S")) continue;
    if (line[left - 1] === "S" || line[right + 1] === "S") continue;
    return true;
  }
  return false;
}

// An open three is a three that one more stone can turn into a straight four.
function isOpenThree(line: LineCell[]): boolean {
  for (let index = REACH - 4; index <= REACH + 4; index++) {
    if (line[index] !== "E") continue;
    const next = line.slice();
    next[index] = "S";
    if (hasStraightFour(next)) return true;
  }
  return false;
}

// A "five" verdict means exactly `winLength` stones in a row, whatever the length.
export function evaluateMove(
  board: Board,
  point: Point,
  color: Color,
  winLength: number = WIN_LENGTH,
): MoveVerdict {
  if (cellAt(board, point) !== null) return { kind: "occupied" };

  let fours = 0;
  let openThrees = 0;
  for (const direction of DIRECTIONS) {
    const line = readLine(board, point, direction, color);
    const [start, end] = runAround(line, REACH);
    if (end - start + 1 === winLength) {
      const [dr, dc] = direction;
      const winning: Point[] = [];
      for (let i = start; i <= end; i++) {
        const offset = i - REACH;
        winning.push({ row: point.row + dr * offset, col: point.col + dc * offset });
      }
      return { kind: "five", line: winning };
    }
    const directionFours = countFours(line);
    fours += directionFours;
    if (directionFours === 0 && isOpenThree(line)) openThrees++;
  }

  if (winLength !== WIN_LENGTH) return { kind: "normal" };
  if (fours >= 2) return { kind: "forbidden", rule: "4-4" };
  if (openThrees >= 2) return { kind: "forbidden", rule: "3-3" };
  return { kind: "normal" };
}

export function isLegalMove(
  board: Board,
  point: Point,
  color: Color,
  winLength: number = WIN_LENGTH,
): boolean {
  const verdict = evaluateMove(board, point, color, winLength);
  return verdict.kind === "five" || verdict.kind === "normal";
}

export function legalMoves(board: Board, color: Color, winLength: number = WIN_LENGTH): Point[] {
  return emptyPoints(board).filter((point) => isLegalMove(board, point, color, winLength));
}
