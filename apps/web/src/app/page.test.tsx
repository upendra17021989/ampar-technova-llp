import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import HomePage from "./page";

describe("HomePage", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json([
      { urn: "urn:li:share:7532077493080649728", title: "Embedded LinkedIn post", height: 668, collapsed: true, visible: true },
      { urn: "urn:li:share:7526247312067653632", title: "Embedded LinkedIn post 2", height: 591, collapsed: true, visible: true },
      { urn: "urn:li:share:7515705708143730688", title: "Embedded LinkedIn post 3", height: 668, collapsed: true, visible: true },
    ])));
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("presents the primary value proposition and quote action", () => {
    render(<HomePage />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /Engineering Tomorrow's Corrosion-Resistant Solutions/i,
      }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /Request a Quote/i })).not.toHaveLength(0);
    expect(screen.getAllByText("FRP Engineering")).not.toHaveLength(0);
    expect(screen.getAllByText("Dual Laminate")).not.toHaveLength(0);
    const feed = screen.getByRole("region", { name: "LinkedIn updates" });
    expect(feed.closest(".home-hero")).toBeInTheDocument();
  });

  it("embeds the supplied LinkedIn post and links to its original", async () => {
    render(<HomePage />);

    const embed = await screen.findByTitle("Embedded LinkedIn post");
    expect(embed).toHaveAttribute("src", "https://www.linkedin.com/embed/feed/update/urn:li:share:7532077493080649728?collapsed=1");
    expect(embed).toHaveAttribute("height", "668");
    expect(screen.getByRole("link", { name: /View on LinkedIn: Embedded LinkedIn post/i })).toHaveAttribute(
      "href",
      "https://www.linkedin.com/feed/update/urn:li:share:7532077493080649728/",
    );

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    const secondEmbed = screen.getByTitle("Embedded LinkedIn post 2");
    expect(secondEmbed).toHaveAttribute("src", "https://www.linkedin.com/embed/feed/update/urn:li:share:7526247312067653632?collapsed=1");
    expect(secondEmbed).toHaveAttribute("height", "591");
    expect(screen.getByRole("link", { name: /View on LinkedIn: Embedded LinkedIn post 2/i })).toHaveAttribute(
      "href",
      "https://www.linkedin.com/feed/update/urn:li:share:7526247312067653632/",
    );

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    const thirdEmbed = screen.getByTitle("Embedded LinkedIn post 3");
    expect(thirdEmbed).toHaveAttribute("src", "https://www.linkedin.com/embed/feed/update/urn:li:share:7515705708143730688?collapsed=1");
    expect(thirdEmbed).toHaveAttribute("height", "668");

    fireEvent.click(screen.getByRole("button", { name: "Previous" }));
    expect(screen.getByTitle("Embedded LinkedIn post 2")).toBeInTheDocument();
  });
});
