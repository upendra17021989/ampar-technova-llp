import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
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
    vi.useRealTimers();
    vi.restoreAllMocks();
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
    expect(screen.getByRole("link", { name: /Storage Equipment/i })).toHaveAttribute("href", "/products#storage-equipment");
    expect(screen.getByRole("link", { name: "See our quality approach" })).toHaveAttribute("href", "/quality");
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
    const firstDot = screen.getByRole("button", { name: "Go to post 1 of 3" });
    fireEvent.click(firstDot);
    expect(firstDot).toHaveAttribute("aria-current", "true");
    expect(screen.getByTitle("Embedded LinkedIn post")).toBeInTheDocument();
  });

  it("loops automatically, pauses on hover and allows the visitor to stop rotation", async () => {
    vi.useFakeTimers();
    vi.spyOn(document, "hidden", "get").mockReturnValue(false);
    vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })));
    await act(async () => { render(<HomePage />); });

    const tick = () => act(() => vi.advanceTimersByTime(12000));
    expect(screen.getByRole("status")).toHaveTextContent("Post 1 of 3");
    tick();
    expect(screen.getByRole("status")).toHaveTextContent("Post 2 of 3");
    tick();
    tick();
    expect(screen.getByRole("status")).toHaveTextContent("Post 1 of 3");

    const post = screen.getByRole("region", { name: "Scrollable LinkedIn post" });
    fireEvent.mouseEnter(post);
    tick();
    expect(screen.getByRole("status")).toHaveTextContent("Post 1 of 3");
    fireEvent.mouseLeave(post);

    fireEvent.click(screen.getByRole("button", { name: "Pause auto-rotation" }));
    tick();
    expect(screen.getByRole("status")).toHaveTextContent("Post 1 of 3");
    fireEvent.click(screen.getByRole("button", { name: "Play auto-rotation" }));
    tick();
    expect(screen.getByRole("status")).toHaveTextContent("Post 2 of 3");
  });

  it("starts paused when the visitor prefers reduced motion", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })));
    await act(async () => { render(<HomePage />); });

    expect(screen.getByRole("button", { name: "Play auto-rotation" })).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(12000));
    expect(screen.getByRole("status")).toHaveTextContent("Post 1 of 3");
  });
});
