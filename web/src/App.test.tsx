import { render, screen } from "@testing-library/react";
import { axe } from "jest-axe";
import { describe, expect, it } from "vitest";
import { App } from "./App";

describe("App", () => {
  it("renders the heading with no obvious accessibility violations", async () => {
    const { container } = render(<App />);
    expect(screen.getByRole("heading", { name: /notjustinmyhead/i })).toBeTruthy();
    const results = await axe(container);
    expect(results.violations).toEqual([]);
  });
});
