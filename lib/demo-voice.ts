const RATE = 8000;

// a silent clip, so demos can play a voice note without shipping a recording
export function demoVoice(seconds: number, seed = 1) {
  const length = seconds * RATE;
  const header = new DataView(new ArrayBuffer(44));
  const text = (at: number, value: string) => [...value].forEach((c, i) => header.setUint8(at + i, c.charCodeAt(0)));
  text(0, "RIFF");
  header.setUint32(4, 36 + length, true);
  text(8, "WAVEfmt ");
  header.setUint32(16, 16, true);
  header.setUint16(20, 1, true);
  header.setUint16(22, 1, true);
  header.setUint32(24, RATE, true);
  header.setUint32(28, RATE, true);
  header.setUint16(32, 1, true);
  header.setUint16(34, 8, true);
  text(36, "data");
  header.setUint32(40, length, true);
  const bytes = String.fromCharCode(...new Uint8Array(header.buffer)) + "\x80".repeat(length);

  return {
    src: `data:audio/wav;base64,${btoa(bytes)}`,
    duration: seconds,
    // rounded so the server and the browser draw the same bars
    waveform: Array.from({ length: 40 }, (_, i) => Math.round(100 * Math.abs(Math.sin(i * 0.9 + seed) * 0.6 + Math.sin(i * 2.3 + seed * 3) * 0.4)) / 100),
  };
}
