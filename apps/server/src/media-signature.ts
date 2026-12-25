// Only inspect the beginning of the object. Bound memory by cancelling the stream after reading the prefix.
export async function matchesMediaSignature(response: Response, type: string) {
  const reader = response.body?.getReader();
  if (!reader) return false;
  const bytes = new Uint8Array(128);
  let count = 0;
  try {
    while (count < bytes.length) {
      const chunk = await reader.read();
      if (chunk.done) break;
      if (!(chunk.value instanceof Uint8Array)) return false;
      const part = chunk.value.subarray(0, bytes.length - count);
      bytes.set(part, count);
      count += part.length;
    }
  } finally {
    await reader.cancel();
  }
  const starts = (...expected: number[]) =>
    expected.every((byte, index) => index < count && bytes[index] === byte);
  const header = new TextDecoder().decode(bytes.subarray(0, count));
  switch (type) {
    case "image/png":
      return starts(
        137,
        80,
        78,
        71,
        13,
        10,
        26,
        10,
        0,
        0,
        0,
        13,
        73,
        72,
        68,
        82,
      );
    case "image/jpeg":
      return starts(255, 216, 255);
    case "image/gif":
      return count >= 13 && /^GIF8[79]a/u.test(header);
    case "video/webm":
      return starts(26, 69, 223, 163) && header.includes("webm");
    case "video/quicktime":
      return header.slice(4, 12) === "ftypqt  ";
    case "video/mp4":
      return /^ftyp(?:iso.|mp4[12]|avc1|M4V |dash|MSNV)/u.test(header.slice(4));
    default:
      return false;
  }
}
