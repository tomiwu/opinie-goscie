import { describe, expect, it } from "vitest";
import { readBody, socketIp } from "./http.js";

async function* parts(chunks: (Buffer | string)[]): AsyncIterable<Buffer | string> {
  for (const chunk of chunks) yield chunk;
}

describe("socketIp", () => {
  it("uses the socket address when X-Forwarded-For is set", () => {
    expect(socketIp({ remoteAddress: "192.0.2.10", forwardedFor: "198.51.100.20" })).toBe(
      "192.0.2.10",
    );
  });

  it("uses 127.0.0.1 when the socket has no address", () => {
    expect(socketIp({ remoteAddress: undefined, forwardedFor: "198.51.100.20" })).toBe("127.0.0.1");
  });

  it("keeps an empty socket address", () => {
    expect(socketIp({ remoteAddress: "", forwardedFor: ["198.51.100.20"] })).toBe("");
  });
});

describe("readBody", () => {
  it("joins chunks up to the limit", async () => {
    expect(await readBody(parts([Buffer.from("hel"), "lo"]), 8)).toBe("hello");
    expect(await readBody(parts([Buffer.from("abcd")]), 4)).toBe("abcd");
    expect(await readBody(parts([]), 8)).toBe("");
  });

  it("returns a short stand-in when the body is over the limit", async () => {
    expect(await readBody(parts([Buffer.from("abcdef")]), 4)).toBe("xxxxx");
    expect(await readBody(parts([Buffer.from("abc"), Buffer.from("def")]), 4)).toBe("xxxxx");
  });
});
