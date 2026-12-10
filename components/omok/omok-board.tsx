import { cn } from "@/lib/utils";
import type { Board, Color, Point } from "@/lib/omok/board";
import { COLOR_LABEL } from "@/lib/omok/labels";

const STONE_CLASS: Record<Color, string> = {
  black: "bg-omok-black",
  white: "bg-omok-white border border-omok-line/40",
  red: "bg-omok-red",
};

const COLUMNS = "ABCDEFGHIJKLMNOPQRS";

export function pointName({ row, col }: Point): string {
  return `${COLUMNS[col]}${row + 1}`;
}

type OmokBoardProps = {
  board: Board;
  lastMove: Point | null;
  winningPoints: Point[];
  canPlay: boolean;
  onPlay: (point: Point) => void;
};

export function OmokBoard({ board, lastMove, winningPoints, canPlay, onPlay }: OmokBoardProps) {
  const size = board.size;
  const winning = new Set(winningPoints.map((point) => point.row * size + point.col));
  const lastIndex = lastMove ? lastMove.row * size + lastMove.col : -1;

  return (
    <div
      role="group"
      aria-label="오목판"
      className="relative aspect-square w-full rounded-2xl bg-omok-board p-[2%] shadow-sm"
    >
      <div className="relative size-full">
        <svg
          aria-hidden
          viewBox={`0 0 ${size} ${size}`}
          className="absolute inset-0 size-full text-omok-line"
        >
          {Array.from({ length: size }, (_, i) => (
            <g key={i} stroke="currentColor" strokeWidth={0.04}>
              <line x1={0.5} y1={i + 0.5} x2={size - 0.5} y2={i + 0.5} />
              <line x1={i + 0.5} y1={0.5} x2={i + 0.5} y2={size - 0.5} />
            </g>
          ))}
          {starPoints(size).map(({ row, col }) => (
            <circle key={`${row}-${col}`} cx={col + 0.5} cy={row + 0.5} r={0.1} fill="currentColor" />
          ))}
        </svg>
        <div
          className="relative grid size-full"
          style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
        >
          {board.cells.map((cell, index) => {
            const point = { row: Math.floor(index / size), col: index % size };
            const isLast = index === lastIndex;
            const isWinning = winning.has(index);
            const description = cell
              ? `${COLOR_LABEL[cell]} 돌${isLast ? ", 마지막 수" : ""}${isWinning ? ", 5목" : ""}`
              : "빈 자리";
            return (
              <button
                key={index}
                type="button"
                aria-label={`${pointName(point)} ${description}`}
                disabled={!canPlay || cell !== null}
                onClick={() => onPlay(point)}
                className="group/point relative flex items-center justify-center outline-none focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default enabled:cursor-pointer"
              >
                {cell ? (
                  <span
                    data-stone={cell}
                    className={cn(
                      "flex size-[86%] items-center justify-center rounded-full shadow-sm",
                      STONE_CLASS[cell],
                      isWinning && "ring-3 ring-primary ring-offset-1 ring-offset-omok-board",
                    )}
                  >
                    {isLast && (
                      <span
                        data-last-move
                        className={cn(
                          "size-[30%] rounded-full",
                          cell === "white" ? "bg-omok-red" : "bg-omok-white",
                        )}
                      />
                    )}
                  </span>
                ) : (
                  canPlay && (
                    <span className="size-[40%] rounded-full bg-omok-black/0 transition-colors group-hover/point:bg-omok-black/25" />
                  )
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function starPoints(size: number): Point[] {
  if (size !== 15) return [];
  return [3, 7, 11].flatMap((row) => [3, 7, 11].map((col) => ({ row, col })));
}
