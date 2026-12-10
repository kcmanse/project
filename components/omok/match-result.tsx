import { SeatName } from "@/components/omok/seat-list";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { MatchState } from "@/lib/omok/match";
import { controllerLabel } from "@/lib/omok/labels";

type MatchResultProps = {
  match: MatchState;
  onReplay: () => void;
  onChangeSettings: () => void;
};

const TITLE = {
  decided: "대국 결과",
  draw: "무승부로 끝났습니다",
  forfeit: "포기했습니다",
} as const;

export function MatchResult({ match, onReplay, onChangeSettings }: MatchResultProps) {
  const me = match.seats.find((seat) => seat.controller === "human")!;
  // 1:1:1 — I won first and only engine seats were left.
  const endedWithEnginesOnly =
    match.mode === "1v1v1" && match.outcome === "draw" && match.ranks[me.id] === 1 &&
    match.seats.every((seat) => seat.id === me.id || match.ranks[seat.id] === 2);
  const standings = [...match.seats].sort((a, b) => match.ranks[a.id] - match.ranks[b.id]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{TITLE[match.outcome!]}</CardTitle>
        <CardDescription>
          나는 {match.ranks[me.id]}위입니다.
          {endedWithEnginesOnly && " 남은 자리가 모두 엔진 플레이어라 공동 2위로 끝냈습니다."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ol aria-label="순위" className="flex flex-col gap-2 text-sm">
          {standings.map((seat) => (
            <li key={seat.id} className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-3">
                <span className="w-8 font-semibold tabular-nums">{match.ranks[seat.id]}위</span>
                <SeatName seat={seat} mode={match.mode} />
              </span>
              <Badge variant={seat.controller === "human" ? "default" : "outline"}>
                {controllerLabel(seat)}
              </Badge>
            </li>
          ))}
        </ol>
      </CardContent>
      <CardFooter className="flex flex-col gap-2 sm:flex-row">
        <Button className="w-full sm:flex-1" onClick={onReplay}>
          같은 설정으로 다시 하기
        </Button>
        <Button variant="outline" className="w-full sm:flex-1" onClick={onChangeSettings}>
          대전 방식 다시 고르기
        </Button>
      </CardFooter>
    </Card>
  );
}
