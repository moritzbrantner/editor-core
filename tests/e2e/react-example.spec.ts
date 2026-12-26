import { expect, test, type Page } from "@playwright/test";

const notice = (page: Page) => page.getByRole("tabpanel").getByRole("status");
const command = (page: Page, name: RegExp) =>
  page.getByRole("group", { name: "Commands" }).getByRole("button", { name });
const historySteps = (page: Page) =>
  page.getByRole("list", { name: "History steps" }).getByRole("button");

test("edits, saves, downloads and imports the example document", async ({ page }) => {
  await page.goto("/");

  const title = page.getByLabel("Document title");
  const body = page.getByLabel("Document body");

  await expect(page.getByRole("heading", { name: /Editor Core/u })).toBeVisible();
  await expect(title).toHaveValue("Untitled Draft");
  await expect(page.getByTestId("save-state")).toContainText("No changes yet");

  await title.fill("Release Checklist");
  await body.fill("Draft the release notes and verify the editor integrations.");

  await expect(page.getByRole("button", { exact: true, name: "Release Checklist" })).toBeVisible();
  await expect(page.getByText("9 words")).toBeVisible();
  await expect(page.getByTestId("save-state")).toContainText("Unsaved changes");

  await page.getByRole("button", { exact: true, name: "Moss" }).click();
  await expect(page.getByRole("button", { exact: true, name: "Moss" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  await command(page, /^Save/u).click();
  await expect(notice(page)).toContainText("Saved in this browser");
  await expect(page.getByTestId("save-state")).toContainText("Saved in this browser");

  const downloadPromise = page.waitForEvent("download");
  await command(page, /Download JSON/u).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("Release Checklist.json");
  await expect(notice(page)).toContainText("Downloaded Release Checklist.json");

  await command(page, /Undo/u).click();
  await expect(notice(page)).toContainText("Undone: changed colour to Moss");
  await expect(page.getByRole("button", { exact: true, name: "Moss" })).toHaveAttribute(
    "aria-pressed",
    "false",
  );

  await page.getByLabel("Import document JSON file").setInputFiles({
    buffer: Buffer.from("{"),
    mimeType: "application/json",
    name: "broken.json",
  });
  await expect(notice(page)).toContainText("broken.json is not a valid JSON file");
  await expect(title).toHaveValue("Release Checklist");

  await page.getByLabel("Import document JSON file").setInputFiles({
    buffer: Buffer.from(
      JSON.stringify({
        document: {
          accent: "coral",
          body: "Imported body text.",
          title: "Imported Draft",
        },
        format: "@moenarch/editor-core/example-document",
        schemaVersion: 1,
      }),
    ),
    mimeType: "application/json",
    name: "document.json",
  });
  await expect(title).toHaveValue("Imported Draft");
  await expect(notice(page)).toContainText("Opened document.json");

  // The import was not saved, so the browser still holds the saved draft.
  await page.reload();
  await expect(title).toHaveValue("Release Checklist");
  await expect(page.getByTestId("save-state")).toContainText("Saved in this browser");
});

test("steps through named changes with the history list and shortcuts", async ({ page }) => {
  await page.goto("/");
  const title = page.getByLabel("Document title");

  await title.click();
  await title.press("End");
  await title.pressSequentially(" Two");
  await page.getByLabel("Document body").fill("Short text.");
  await page.getByRole("button", { name: "Coral" }).click();

  // Typing in one field without a pause is one step.
  await expect(historySteps(page)).toHaveText([
    "Start",
    "Changed title",
    "Changed text",
    "Changed colour to Coralnow",
  ]);

  await historySteps(page).nth(1).click();
  await expect(page.getByLabel("Document body")).toHaveValue(/^Type here/u);
  await expect(title).toHaveValue("Untitled Draft Two");

  await title.press("ControlOrMeta+z");
  await expect(title).toHaveValue("Untitled Draft");
  await title.press("ControlOrMeta+z");
  await expect(notice(page)).toContainText("Nothing to undo");
  await title.press("ControlOrMeta+Shift+z");
  await expect(title).toHaveValue("Untitled Draft Two");
  await title.press("ControlOrMeta+s");
  await expect(notice(page)).toContainText("Saved in this browser");
});

test("asks before starting over", async ({ page }) => {
  await page.goto("/");
  const title = page.getByLabel("Document title");
  await title.fill("Keep me");

  await command(page, /Start over/u).click();
  await page.getByRole("button", { name: "Keep my draft" }).click();
  await expect(title).toHaveValue("Keep me");

  await command(page, /Start over/u).click();
  await page.getByRole("button", { name: "Replace my draft" }).click();
  await expect(title).toHaveValue("Untitled Draft");
});

test("links the document outline to the document", async ({ page }) => {
  await page.goto("/");
  const parts = page.getByRole("list", { name: "Document parts" });

  await parts.getByRole("button", { name: "Text" }).click();
  await expect(page.getByLabel("Document body")).toBeFocused();
  await page.getByLabel("Document title").focus();
  await expect(parts.getByRole("button", { exact: true, name: "Title" })).toHaveAttribute(
    "aria-current",
    "true",
  );
});

test("writes shortcuts for the visitor's platform", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "userAgentData", { value: { platform: "macOS" } });
  });
  await page.goto("/");
  const save = command(page, /^Save/u);
  await expect(save.locator("kbd")).toHaveText("⌘S");
  await expect(save).toHaveAccessibleName("Save Command S");
});

test("fits a phone without sideways scrolling", async ({ page }) => {
  await page.setViewportSize({ height: 844, width: 390 });
  await page.goto("/");

  await expect(command(page, /Start over/u)).toBeHidden();
  await page.getByRole("button", { name: "More" }).click();
  await expect(command(page, /Start over/u)).toBeVisible();
  await expect(page.getByRole("list", { name: "Document parts" })).toBeHidden();

  for (const tab of ["Document editor", "Item editor"]) {
    await page.getByRole("tab", { name: tab }).click();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  }
});

test("reuses undo and commands for a document of items", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Document title").fill("Unsaved title");
  await page.getByRole("tab", { name: "Item editor" }).click();

  const track = page.getByRole("list", { name: "Track" }).getByRole("listitem");
  await expect(track).toHaveText(["Item A", "Item B"]);
  await page.getByRole("button", { name: "Swap items" }).click();
  await expect(track).toHaveText(["Item B", "Item A"]);

  await page.getByRole("button", { name: "Move Item A right" }).click();
  await expect(notice(page)).toContainText("Item A is at 40");
  await page.getByRole("button", { name: /^Undo/u }).click();
  await expect(notice(page)).toContainText("Item A is at 0");

  // Switching tabs keeps unsaved work, and shortcuts act only on the open tab.
  await page.keyboard.press("ControlOrMeta+z");
  await expect(track).toHaveText(["Item A", "Item B"]);
  await page.getByRole("tab", { name: "Document editor" }).click();
  await expect(page.getByLabel("Document title")).toHaveValue("Unsaved title");
});
