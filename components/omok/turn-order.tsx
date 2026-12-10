import { ChevronRight } from "lucide-react";
import { Fragment } from "react";

import { StoneSwatch } from "@/components/omok/seat-list";
import { cn } from "@/lib/utils";
import type { MatchState } from "@/lib/omok/match";
import { seatLabel } from "@/lib/omok/labels";

// Seats in turn order, one chip each; the seat to move is highlighted.
export function TurnOrder({ match }: { match: MatchState }) {
  return (
    <ol aria-label="진행 순서" className="flex flex-wrap items-center gap-1.5">
      {match.seats.map((seat, index) => {
        const isTurn = match.turn === index;
        const rank = match.ranks[seat.id];
        const isOut = rank !== undefined;
        return (
          <Fragment key={seat.id}>
            {index > 0 && (
              <li aria-hidden className="text-muted-foreground">
                <ChevronRight className="size-4" />
              </li>
            )}
            <li
              aria-current={isTurn ? "step" : undefined}
              className={cn(
                "flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-colors",
                isTurn
                  ? "border-primary bg-primary text-primary-foreground font-semibold shadow-sm ring-2 ring-primary/30"
                  : "bg-card text-muted-foreground",
                isOut && "opacity-50",
              )}
            >
              <StoneSwatch color={seat.color} className={cn(isTurn && "ring-2 ring-primary-foreground")} />
              <span>{seatLabel(seat)}</span>
              {seat.controller === "human" && <span className="text-xs">나</span>}
              {isOut && <span className="text-xs">{rank}위</span>}
            </li>
          </Fragment>
        );
      })}
    </ol>
  );
}
