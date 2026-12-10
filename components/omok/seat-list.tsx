import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { Color } from "@/lib/omok/board";
import type { MatchState, Seat } from "@/lib/omok/match";
import { COLOR_LABEL, controllerLabel, seatLabel } from "@/lib/omok/labels";

const SWATCH_CLASS: Record<Color, string> = {
  black: "bg-omok-black",
  white: "bg-omok-white border border-border",
  red: "bg-omok-red",
};

export function StoneSwatch({ color, className }: { color: Color; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("size-3.5 shrink-0 rounded-full", SWATCH_CLASS[color], className)}
    />
  );
}

export function SeatName({ seat, mode }: { seat: Seat; mode: MatchState["mode"] }) {
  return (
    <span className="flex items-center gap-2">
      <StoneSwatch color={seat.color} />
      <span className="font-medium">{seatLabel(seat)}</span>
      {mode === "2v2" && (
        <span className="text-muted-foreground">{COLOR_LABEL[seat.color]} 팀</span>
      )}
    </span>
  );
}

export function SeatList({ match }: { match: MatchState }) {
  return (
    <ul aria-label="자리" className="flex flex-col gap-2">
      {match.seats.map((seat, index) => {
        const rank = match.ranks[seat.id];
        const isTurn = match.turn === index;
        return (
          <li
            key={seat.id}
            aria-current={isTurn ? "true" : undefined}
            className={cn(
              "flex items-center justify-between gap-3 rounded-xl border px-3 py-2 text-sm",
              isTurn && "border-primary bg-muted",
            )}
          >
            <SeatName seat={seat} mode={match.mode} />
            <span className="flex items-center gap-1.5">
              <Badge variant={seat.controller === "human" ? "default" : "outline"}>
                {controllerLabel(seat)}
              </Badge>
              {isTurn && <Badge variant="secondary">차례</Badge>}
              {rank !== undefined && <Badge variant="secondary">{rank}위</Badge>}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
