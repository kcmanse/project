import {
  createBoard,
  evaluateMove,
  isBoardFull,
  legalMoves,
  placeStone,
  WIN_LENGTH,
  type Board,
  type Color,
  type Point,
} from "@/lib/omok/board";

export type Mode = "1v1" | "1v1v1" | "2v2";

export type Seat = {
  id: string;
  color: Color;
  // Seat number within a 2:2 team (흑1, 흑2); null when a color has one seat.
  number: 1 | 2 | null;
  controller: "human" | "engine";
};

export type MatchState = {
  mode: Mode;
  // Stones in a row that win: 5 normally, 4 in 1:1:1.
  winLength: number;
  board: Board;
  // In turn order.
  seats: Seat[];
  // Index into seats of the seat to move; null once the match is over.
  turn: number | null;
  ranks: Record<string, number>;
  outcome: null | "decided" | "draw" | "forfeit";
  winningLines: { seatId: string; line: Point[] }[];
  lastMove: { point: Point; seatId: string } | null;
};

export type MoveResult =
  | { ok: true; state: MatchState }
  | { ok: false; reason: "finished" | "occupied" | "3-3" | "4-4" };

export function colorsFor(mode: Mode): Color[] {
  return mode === "1v1v1" ? ["black", "white", "red"] : ["black", "white"];
}

// Three colors on one board block each other too often for five: 1:1:1 plays to four.
export function winLengthFor(mode: Mode): number {
  return mode === "1v1v1" ? 4 : WIN_LENGTH;
}

export function createMatch(mode: Mode, humanColor: Color): MatchState {
  const seats: Seat[] =
    mode === "2v2"
      ? ([1, 2] as const).flatMap((number) =>
          (["black", "white"] as const).map((color) => ({
            id: `${color}-${number}`,
            color,
            number,
            controller: color === humanColor && number === 1 ? "human" : "engine",
          })),
        )
      : colorsFor(mode).map((color) => ({
          id: color,
          color,
          number: null,
          controller: color === humanColor ? "human" : "engine",
        }));

  return {
    mode,
    winLength: winLengthFor(mode),
    board: createBoard(),
    seats,
    turn: 0,
    ranks: {},
    outcome: null,
    winningLines: [],
    lastMove: null,
  };
}

export function playMove(state: MatchState, point: Point): MoveResult {
  const seat = currentSeat(state);
  if (seat === null) return { ok: false, reason: "finished" };

  const verdict = evaluateMove(state.board, point, seat.color, state.winLength);
  if (verdict.kind === "occupied") return { ok: false, reason: "occupied" };
  if (verdict.kind === "forbidden") return { ok: false, reason: verdict.rule };

  const board = placeStone(state.board, point, seat.color);
  let next: MatchState = { ...state, board, lastMove: { point, seatId: seat.id } };

  if (verdict.kind === "five") {
    next = recordWin(
      { ...next, winningLines: [...state.winningLines, { seatId: seat.id, line: verdict.line }] },
      seat,
    );
    if (next.outcome !== null) return { ok: true, state: next };
  }

  const nextTurn = nextActiveTurn(next, state.turn!);
  if (isBoardFull(board) || legalMoves(board, next.seats[nextTurn].color, state.winLength).length === 0) {
    return { ok: true, state: settleDraw(next) };
  }
  return { ok: true, state: { ...next, turn: nextTurn } };
}

function recordWin(state: MatchState, winner: Seat): MatchState {
  if (state.mode !== "1v1v1") {
    // First five ends the match; teammates share the rank.
    const ranks = Object.fromEntries(
      state.seats.map((seat) => [seat.id, seat.color === winner.color ? 1 : 2]),
    );
    return { ...state, ranks, outcome: "decided", turn: null };
  }

  // 1:1:1 — the winner leaves the turn order and the others play on.
  const ranks = { ...state.ranks, [winner.id]: Object.keys(state.ranks).length + 1 };
  const remaining = state.seats.filter((seat) => ranks[seat.id] === undefined);
  if (remaining.length === 1) {
    ranks[remaining[0].id] = Object.keys(ranks).length + 1;
    return { ...state, ranks, outcome: "decided", turn: null };
  }
  // Nobody is left to watch engines play each other out: end it as a draw.
  if (remaining.every((seat) => seat.controller === "engine")) {
    return settleDraw({ ...state, ranks });
  }
  return { ...state, ranks };
}

// A seat gives up: its color loses and the match ends. In 1:1 and 2:2 the
// other side wins; in 1:1:1 the giver-up is last and the rest share the next
// rank (or keep a rank they already earned).
export function forfeit(state: MatchState, seatId: string): MatchState {
  const quitter = state.seats.find((seat) => seat.id === seatId);
  if (!quitter || state.turn === null || state.ranks[seatId] !== undefined) return state;

  const ranks = { ...state.ranks };
  const open = state.seats.filter((seat) => ranks[seat.id] === undefined);
  const losers = open.filter((seat) => seat.color === quitter.color);
  const others = open.filter((seat) => seat.color !== quitter.color);
  const shared = Object.keys(ranks).length + 1;
  for (const seat of others) ranks[seat.id] = shared;
  const lastRank = state.mode === "1v1v1" ? shared + others.length : shared + 1;
  for (const seat of losers) ranks[seat.id] = lastRank;
  return { ...state, ranks, outcome: "forfeit", turn: null };
}

// Every seat still without a rank shares the next rank.
function settleDraw(state: MatchState): MatchState {
  const shared = Object.keys(state.ranks).length + 1;
  const ranks = { ...state.ranks };
  for (const seat of state.seats) ranks[seat.id] ??= shared;
  return { ...state, ranks, outcome: "draw", turn: null };
}

function nextActiveTurn(state: MatchState, from: number): number {
  for (let step = 1; step <= state.seats.length; step++) {
    const index = (from + step) % state.seats.length;
    if (state.ranks[state.seats[index].id] === undefined) return index;
  }
  return from;
}

export function currentSeat(state: MatchState): Seat | null {
  return state.turn === null ? null : state.seats[state.turn];
}
