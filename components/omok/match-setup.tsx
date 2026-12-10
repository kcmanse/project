"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FieldDescription, FieldGroup, FieldLegend, FieldSet } from "@/components/ui/field";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { Color } from "@/lib/omok/board";
import { colorsFor, type Mode } from "@/lib/omok/match";
import { COLOR_LABEL, MODE_LABEL } from "@/lib/omok/labels";

export type MatchSettings = { mode: Mode; color: Color };

const MODES: Mode[] = ["1v1", "1v1v1", "2v2"];

const MODE_DESCRIPTION: Record<Mode, string> = {
  "1v1": "엔진 플레이어 한 자리와 1:1로 둡니다.",
  "1v1v1": "세 자리가 각자 둡니다. 먼저 4목을 만든 자리가 빠지고 나머지가 순위를 가립니다.",
  "2v2": "같은 색 두 자리가 한 팀입니다. 내 팀에도 엔진 플레이어 팀원이 들어갑니다.",
};

type MatchSetupProps = {
  initial: MatchSettings;
  onStart: (settings: MatchSettings) => void;
};

export function MatchSetup({ initial, onStart }: MatchSetupProps) {
  const [mode, setMode] = useState<Mode>(initial.mode);
  const [color, setColor] = useState<Color>(initial.color);
  const colors = colorsFor(mode);

  function changeMode(next: Mode) {
    setMode(next);
    if (!colorsFor(next).includes(color)) setColor("black");
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>혼자 두기</CardTitle>
        <CardDescription>
          대전 방식과 내 색을 고르면 나머지 자리는 엔진 플레이어가 채웁니다.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <FieldGroup>
          <FieldSet>
            <FieldLegend variant="label">대전 방식</FieldLegend>
            <ToggleGroup
              variant="outline"
              value={[mode]}
              onValueChange={(value) => value[0] && changeMode(value[0] as Mode)}
            >
              {MODES.map((option) => (
                <ToggleGroupItem key={option} value={option} className="min-w-16">
                  {MODE_LABEL[option]}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <FieldDescription>{MODE_DESCRIPTION[mode]}</FieldDescription>
          </FieldSet>
          <FieldSet>
            <FieldLegend variant="label">내 색</FieldLegend>
            <ToggleGroup
              variant="outline"
              value={[color]}
              onValueChange={(value) => value[0] && setColor(value[0] as Color)}
            >
              {colors.map((option) => (
                <ToggleGroupItem key={option} value={option} className="min-w-16">
                  {COLOR_LABEL[option]}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <FieldDescription>항상 흑이 먼저 둡니다.</FieldDescription>
          </FieldSet>
        </FieldGroup>
      </CardContent>
      <CardFooter>
        <Button size="lg" className="w-full" onClick={() => onStart({ mode, color })}>
          대국 시작
        </Button>
      </CardFooter>
    </Card>
  );
}
