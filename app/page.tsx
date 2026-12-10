import { OmokGame } from "@/components/omok/omok-game";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6">
      <header className="flex items-baseline justify-between gap-4">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">Omok_대전</h1>
        <p className="text-sm text-muted-foreground">엔진 플레이어와 혼자 두기</p>
      </header>
      <OmokGame />
    </main>
  );
}
