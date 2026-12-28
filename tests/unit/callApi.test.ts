import { afterEach, describe, expect, it, vi } from "vitest";
import { callApi } from "@/lib/callApi";

const respond = (response: Response) => vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response));

afterEach(() => vi.unstubAllGlobals());

describe("callApi", () => {
  it("returns the data", async () => {
    respond(Response.json({ data: { id: "1" } }));
    expect(await callApi("GET", "/api/venues")).toEqual({ id: "1" });
  });

  it("accepts an empty response", async () => {
    respond(new Response(null, { status: 204 }));
    expect(await callApi("DELETE", "/api/venues/1")).toBeUndefined();
  });

  it("throws the server message with its field details", async () => {
    const details = [{ path: "venueId", message: "Already booked" }];
    respond(Response.json({ error: { message: "Venue is booked", details } }, { status: 409 }));
    await expect(callApi("POST", "/api/events", {})).rejects.toMatchObject({
      message: "Venue is booked",
      status: 409,
      details,
    });
  });

  it("handles a response that is not JSON", async () => {
    respond(new Response("<html>", { status: 502 }));
    await expect(callApi("GET", "/api/venues")).rejects.toThrow("Something went wrong");
  });

  it("handles a network failure", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));
    await expect(callApi("GET", "/api/venues")).rejects.toThrow("Could not reach the server");
  });
});
