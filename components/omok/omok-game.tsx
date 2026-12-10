"use client";

import { useEffect, useState } from "react";

import { MatchResult } from "@/components/omok/match-result";
import { MatchSetup, type MatchSettings } from "@/components/omok/match-setup";
import { OmokBoard } from "@/components/omok/omok-board";
import { SeatList, SeatName } from "@/components/omok/seat-list";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Point } from "@/lib/omok/board";
import { chooseEngineMove } from "@/lib/omok/engine";
import { createMatch, currentSeat, playMove, type MatchState } from "@/lib/omok/match";
import { MODE_LABEL, seatLabel } from "@/lib/omok/labels";

// Long enough to follow each engine move by eye, even several in a row.
export const ENGINE_DELAY_MS = 800;

const DEFAULT_SETTINGS: MatchSettings = { mode: "1v1", color: "black" };

export function OmokGame() {
  const [settings, setSettings] = useState<MatchSettings>(DEFAULT_SETTINGS);
  const [match, setMatch] = useState<MatchState | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (match === null || currentSeat(match)?.controller !== "engine") return;
    const timer = setTimeout(() => {
      const move = chooseEngineMove(match, Math.random);
      const result = playMove(match, move.point);
      if (result.ok) setMatch(result.state);
    }, ENGINE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [match]);

  function start(next: MatchSettings) {
    setSettings(next);
    setNotice(null);
    setMatch(createMatch(next.mode, next.color));
  }

  function play(point: Point) {
    if (match === null || currentSeat(match)?.controller !== "human") return;
    const result = playMove(match, point);
    if (!result.ok) {
      if (result.reason === "3-3" || result.reason === "4-4") {
        setNotice(`${result.reason} 금지`);
      }
      return;
    }
    setNotice(null);
    setMatch(result.state);
  }

  if (match === null) {
    return (
      <div className="flex flex-1 items-start justify-center sm:items-center">
        <MatchSetup initial={settings} onStart={start} />
      </div>
    );
  }

  const seat = currentSeat(match);
  const me = match.seats.find((candidate) => candidate.controller === "human")!;
  const myRank = match.ranks[me.id];
  const lastMove = match.lastMove;
  const lastSeat = lastMove && match.seats.find((candidate) => candidate.id === lastMove.seatId);

  return (
    <div className="grid flex-1 items-start gap-6 lg:grid-cols-[minmax(0,42rem)_minmax(18rem,1fr)]">
      <section
        aria-label="대국"
        className="mx-auto flex w-full max-w-[min(42rem,calc(100svh-9rem))] flex-col gap-3 lg:mx-0"
      >
        <p aria-live="polite" className="flex min-h-6 flex-wrap items-center gap-x-2 text-sm">
          {seat === null ? (
            <span className="font-medium">대국이 끝났습니다.</span>
          ) : seat.controller === "human" ? (
            <span className="font-medium">내 차례입니다. 빈 교차점에 돌을 놓으세요.</span>
          ) : (
            <span className="font-medium">
              {seatLabel(seat)} 차례 · 엔진 플레이어가 두는 중입니다.
            </span>
          )}
          {lastSeat && (
            <span className="text-muted-foreground">마지막 수: {seatLabel(lastSeat)}</span>
          )}
        </p>
        <OmokBoard
          board={match.board}
          lastMove={lastMove?.point ?? null}
          winningPoints={match.winningLines.flatMap((entry) => entry.line)}
          canPlay={seat?.controller === "human"}
          onPlay={play}
        />
      </section>

      <aside className="flex flex-col gap-4">
        {match.outcome !== null && (
          <MatchResult
            match={match}
            onReplay={() => start(settings)}
            onChangeSettings={() => setMatch(null)}
          />
        )}
        <Card>
          <CardHeader>
            <CardTitle>{MODE_LABEL[match.mode]} 대국</CardTitle>
            <CardDescription className="flex flex-wrap items-center gap-x-2">
              <span>나:</span>
              <SeatName seat={me} mode={match.mode} />
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {notice && (
              <Alert variant="destructive">
                <AlertTitle>{notice}</AlertTitle>
                <AlertDescription>그 자리에는 둘 수 없습니다. 다른 자리를 고르세요.</AlertDescription>
              </Alert>
            )}
            {match.outcome === null && myRank !== undefined && (
              <Alert>
                <AlertTitle>{myRank}위로 확정됐습니다</AlertTitle>
                <AlertDescription>남은 자리가 끝까지 두는 것을 지켜보세요.</AlertDescription>
              </Alert>
            )}
            <SeatList match={match} />
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}
