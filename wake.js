// Listens for "Yoda" on the phone itself. Nothing heard here leaves the device.
import { initKWSModule, createKeywordSpotter } from "https://cdn.jsdelivr.net/npm/@sherpaw/kws@0.3.0/dist/core.js";

const load = async name => {
  const res = await fetch("wake-" + name);
  if (!res.ok) throw new Error(name + ": " + res.status);
  return new Uint8Array(await res.arrayBuffer());
};
const matches = ["▁ Y O D A", "▁ Y O ▁DA", "▁ Y O DER"].map(s => ({ tokens: s.split(" "), score: 1.5, threshold: .15 }));

let spotter;
onmessage = e => { // audio while asleep, or "reset" each time she falls asleep
  if (!spotter) return;
  if (e.data === "reset") spotter.reset();
  else if (spotter.processAudio(e.data.audio, e.data.rate).length) postMessage({ heard: true });
};

try {
  const [module, a, b, decoder, joiner, tokens] = await Promise.all([initKWSModule(),
    load("encoder.0"), load("encoder.1"), load("decoder.onnx"), load("joiner.onnx"), load("tokens.txt")]);
  const encoder = new Uint8Array(a.length + b.length); // split in two to upload it
  encoder.set(a);
  encoder.set(b, a.length);
  for (const [name, data] of Object.entries({ encoder, decoder, joiner, tokens })) module.FS.writeFile("/" + name, data);
  spotter = createKeywordSpotter(module, { keywords: [{ label: "Yoda", matches }],
    model: { encoder: "/encoder", decoder: "/decoder", joiner: "/joiner", tokens: "/tokens" } });
  postMessage({ ready: true });
} catch (err) {
  postMessage({ error: String(err?.message || err) });
}
