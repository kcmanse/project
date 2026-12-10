import { expect, test } from "@playwright/test";

test("홈 화면이 열리고 대전 준비 화면이 보인다", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle("Omok_대전");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Omok_대전");
  await expect(page.getByRole("button", { name: "대국 시작" })).toBeVisible();
});
