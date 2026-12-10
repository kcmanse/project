"use client";

import { useEffect, useState } from "react";

import { MatchResult } from "@/components/omok/match-result";
import { MatchSetup, type MatchSettings } from "@/components/omok/match-setup";
import { OmokBoard } from "@/components/omok/omok-board";
import { TurnOrder } from "@/components/omok/turn-order";
import { SeatList, SeatName, StoneSwatch } from "@/components/omok/seat-list";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Point } from "@/lib/omok/board";
import { chooseEngineMove, ENGINE_DELAY_MS } from "@/lib/omok/engine";
import { createMatch, currentSeat, forfeit, playMove, type MatchState } from "@/lib/omok/match";
import { MODE_LABEL, seatLabel } from "@/lib/omok/labels";
import { cn } from "@/lib/utils";


const DEFAULT_SETTINGS: MatchSettings = { mode: "1v1", color: "black" };

export function OmokGame() {
  const [settings, setSettings] = useState<MatchSettings>(DEFAULT_SETTINGS);
  const [match, setMatch] = useState<MatchState | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmingForfeit, setConfirmingForfeit] = useState(false);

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
    setConfirmingForfeit(false);
    setMatch(createMatch(next.mode, next.color));
  }

  function giveUp() {
    if (match === null) return;
    const me = match.seats.find((candidate) => candidate.controller === "human")!;
    setNotice(null);
    setConfirmingForfeit(false);
    setMatch(forfeit(match, me.id));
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
  const lastMove = match.lastMove;
  const lastSeat = lastMove && match.seats.find((candidate) => candidate.id === lastMove.seatId);

  return (
    <div className="grid flex-1 items-start gap-6 lg:grid-cols-[minmax(0,42rem)_minmax(18rem,1fr)]">
      <section
        aria-label="대국"
        className="mx-auto flex w-full max-w-[min(42rem,calc(100svh-9rem))] flex-col gap-3 lg:mx-0"
      >
        <div
          aria-live="polite"
          className={cn(
            "flex min-h-14 flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border px-4 py-3 text-sm",
            seat?.controller === "human" ? "border-primary bg-muted" : "bg-card",
          )}
        >
          {seat === null ? (
            <span className="font-medium">대국이 끝났습니다.</span>
          ) : (
            <>
              <StoneSwatch color={seat.color} className="size-6" />
              <span className="flex flex-col">
                <span className="text-base font-semibold">{seatLabel(seat)} 차례</span>
                <span className="font-medium">
                  {seat.controller === "human"
                    ? "내 차례입니다. 빈 교차점에 돌을 놓으세요."
                    : "엔진 플레이어가 두는 중입니다."}
                </span>
              </span>
            </>
          )}
          {lastSeat && (
            <span className="ml-auto text-muted-foreground">마지막 수: {seatLabel(lastSeat)}</span>
          )}
        </div>
        <TurnOrder match={match} />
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
            <SeatList match={match} />
            {match.outcome === null &&
              (confirmingForfeit ? (
                <div className="flex flex-col gap-2 rounded-xl border border-destructive/40 p-3 text-sm">
                  <p className="font-medium">정말 포기할까요? 이번 판은 지는 것으로 끝납니다.</p>
                  <div className="flex gap-2">
                    <Button variant="destructive" className="flex-1" onClick={giveUp}>
                      포기 확정
                    </Button>
                    <Button variant="outline" className="flex-1" onClick={() => setConfirmingForfeit(false)}>
                      계속 두기
                    </Button>
                  </div>
                </div>
              ) : (
                <Button variant="outline" onClick={() => setConfirmingForfeit(true)}>
                  포기하기
                </Button>
              ))}
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}
