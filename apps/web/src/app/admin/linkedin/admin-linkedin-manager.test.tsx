import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AdminLinkedInManager } from "./admin-linkedin-manager";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.sessionStorage.clear();
});

describe("AdminLinkedInManager", () => {
  it("previews a new embed and saves its order and visibility", async () => {
    window.sessionStorage.setItem("ampar-admin-session", "Bearer test");
    const fetchMock = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({
        revision: 4,
        posts: [{ urn: "urn:li:share:100", title: "Existing post", height: 668, collapsed: true, visible: true }],
      }))
      .mockImplementationOnce(async (_url, options) => {
        const draft = JSON.parse(String(options?.body));
        return Response.json({ ...draft, revision: 5 });
      });
    vi.stubGlobal("fetch", fetchMock);
    render(<AdminLinkedInManager />);

    const addHeading = await screen.findByRole("heading", { name: "Add a post" });
    const addForm = within(addHeading.closest("form")!);
    fireEvent.change(addForm.getByLabelText("Post title"), { target: { value: "New update" } });
    const embedInput = screen.getByLabelText("LinkedIn embed code or URL");
    fireEvent.change(embedInput, { target: { value: '<iframe src="https://example.com/embed/feed/update/urn:li:share:101"></iframe>' } });
    fireEvent.click(screen.getByRole("button", { name: "Add to draft" }));
    expect(screen.getByRole("alert")).toHaveTextContent("LinkedIn post embed URL");

    fireEvent.change(embedInput, { target: { value: '<iframe src="https://www.linkedin.com/embed/feed/update/urn:li:share:101?collapsed=1" height="591"></iframe>' } });
    fireEvent.click(screen.getByRole("button", { name: "Add to draft" }));
    expect(screen.getByTitle("New update")).toHaveAttribute("height", "591");
    const newPost = within(screen.getByTitle("New update").closest("li")!);
    expect(newPost.getByRole("checkbox", { name: "Show on homepage" })).not.toBeChecked();
    fireEvent.click(newPost.getByRole("checkbox", { name: "Show on homepage" }));
    fireEvent.click(newPost.getByRole("button", { name: "Move New update up" }));
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByRole("status")).toHaveTextContent("LinkedIn posts saved.");
    expect(fetchMock).toHaveBeenLastCalledWith(expect.stringContaining("/api/admin/linkedin-posts"), expect.objectContaining({
      method: "PUT",
      headers: { Authorization: "Bearer test", "Content-Type": "application/json" },
      body: JSON.stringify({
        revision: 4,
        posts: [
          { urn: "urn:li:share:101", height: 591, collapsed: true, title: "New update", visible: true },
          { urn: "urn:li:share:100", title: "Existing post", height: 668, collapsed: true, visible: true },
        ],
      }),
    }));
  });
});
