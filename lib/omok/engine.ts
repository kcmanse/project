import {
  cellAt,
  evaluateMove,
  isLegalMove,
  legalMoves,
  type Board,
  type Color,
  type Point,
} from "@/lib/omok/board";
import { currentSeat, type MatchState } from "@/lib/omok/match";

export type EngineMove = { point: Point; kind: "five" | "block" | "plan" | "wild" };

// Long enough to follow each engine move by eye, even several in a row.
export const ENGINE_DELAY_MS = 800;

// Roughly one move in seven is a wild one. Tune after playing.
export const WILD_RATE = 0.15;
// Points this close to the best score count as standard candidates; a wild
// move never picks one of them.
const STANDARD_CANDIDATES = 6;

const DIRECTIONS: ReadonlyArray<readonly [number, number]> = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
];

export function chooseEngineMove(state: MatchState, random: () => number): EngineMove {
  const seat = currentSeat(state);
  if (seat === null) throw new Error("the match is over");
  const { board, winLength } = state;
  const own = seat.color;
  const opponents = [
    ...new Set(
      state.seats
        .filter((other) => other.color !== own && state.ranks[other.id] === undefined)
        .map((other) => other.color),
    ),
  ];

  const legal = legalMoves(board, own, winLength);
  const ranked = rankCandidates(board, legal, own, opponents, winLength);

  if (random() < WILD_RATE) {
    const standard = new Set(ranked.slice(0, STANDARD_CANDIDATES).map(key));
    const others = legal.filter((point) => !standard.has(key(point)));
    if (others.length > 0) {
      return { point: others[Math.floor(random() * others.length)], kind: "wild" };
    }
  }

  const five = legal.find((point) => evaluateMove(board, point, own, winLength).kind === "five");
  if (five) return { point: five, kind: "five" };

  for (const color of opponents) {
    const threat = legal.find((point) => evaluateMove(board, point, color, winLength).kind === "five");
    if (threat) return { point: threat, kind: "block" };
  }

  return { point: ranked[0], kind: "plan" };
}

const key = ({ row, col }: Point) => `${row},${col}`;

// Legal points near existing stones, best first. An empty board yields the
// center.
function rankCandidates(
  board: Board,
  legal: Point[],
  own: Color,
  opponents: Color[],
  winLength: number,
): Point[] {
  const near = legal.filter((point) => hasNeighbor(board, point, 2));
  if (near.length === 0) {
    const center = { row: Math.floor(board.size / 2), col: Math.floor(board.size / 2) };
    return isLegalMove(board, center, own, winLength) ? [center] : legal.slice(0, 1);
  }
  const center = (board.size - 1) / 2;
  const scored = near.map((point) => {
    const attack = shapeScore(board, point, own, winLength);
    // Guard against the most dangerous opponent only; summing over two
    // opponents in 1:1:1 made every engine purely defensive.
    const defense = Math.max(0, ...opponents.map((color) => shapeScore(board, point, color, winLength)));
    const centrality = -(Math.abs(point.row - center) + Math.abs(point.col - center)) * 0.01;
    return { point, score: attack + defense * 0.5 + centrality };
  });
  return scored.sort((a, b) => b.score - a.score).map((entry) => entry.point);
}

function hasNeighbor(board: Board, point: Point, distance: number): boolean {
  for (let dr = -distance; dr <= distance; dr++) {
    for (let dc = -distance; dc <= distance; dc++) {
      if (dr === 0 && dc === 0) continue;
      const cell = cellAt(board, { row: point.row + dr, col: point.col + dc });
      if (cell !== null && cell !== undefined) return true;
    }
  }
  return false;
}

// How much a stone of `color` at `point` would build, summed over the four
// lines: longer runs with more open ends score higher.
function shapeScore(board: Board, point: Point, color: Color, winLength: number): number {
  let score = 0;
  for (const [dr, dc] of DIRECTIONS) {
    let length = 1;
    let open = 0;
    for (const sign of [1, -1]) {
      let step = 1;
      while (cellAt(board, { row: point.row + dr * step * sign, col: point.col + dc * step * sign }) === color) {
        length++;
        step++;
      }
      const end = cellAt(board, { row: point.row + dr * step * sign, col: point.col + dc * step * sign });
      if (end === null) open++;
    }
    score += runValue(length, open, winLength);
  }
  return score;
}

// Run lengths are scored by how far they are from winning, so the same table
// serves any win length.
function runValue(length: number, open: number, winLength: number): number {
  if (length === winLength) return 1_000_000;
  if (length > winLength || open === 0) return 0;
  const table: Record<number, [number, number]> = {
    1: [5_000, 50_000],
    2: [300, 3_000],
    3: [30, 200],
    4: [2, 10],
  };
  return table[winLength - length][open - 1];
}
