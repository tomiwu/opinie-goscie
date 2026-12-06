export type SocketIpInput = {
  remoteAddress: string | undefined;
  forwardedFor: string | string[] | undefined;
};

// The client can set X-Forwarded-For. Use the socket address for the rate limit.
export function socketIp(input: SocketIpInput): string {
  return input.remoteAddress ?? "127.0.0.1";
}

function asBuffer(chunk: Buffer | string): Buffer {
  if (Buffer.isBuffer(chunk)) return chunk;
  return Buffer.from(chunk);
}

function overLimitBody(limit: number): string {
  return "x".repeat(limit + 1);
}

// The handler rejects a body over the limit. Do not keep the extra bytes.
export async function readBody(
  stream: AsyncIterable<Buffer | string>,
  limit: number,
): Promise<string> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of stream) {
    const buf = asBuffer(chunk);
    size += buf.length;
    if (size > limit) return overLimitBody(limit);
    chunks.push(buf);
  }
  return Buffer.concat(chunks).toString("utf8");
}
