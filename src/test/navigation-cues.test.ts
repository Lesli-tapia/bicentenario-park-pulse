import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { resolve } from "node:path";
import { navigationCues, navigationCueIndex } from "@/parque/navigation-cues";
import { events, routeInstructions } from "@/parque/events";

describe("verified navigation captions", () => {
  for (const [id, cues] of Object.entries(navigationCues)) {
    it(`${id}: uses the supplied phrases and independently transcribed onsets`, () => {
      const srt = readFileSync(resolve("src/parque/transcripts", `${id}.srt`), "utf8");
      const starts = [...srt.matchAll(/(\d\d):(\d\d):(\d\d),(\d\d\d) -->/g)].map(
        ([, h, m, s, ms]) => Number(h) * 3600 + Number(m) * 60 + Number(s) + Number(ms) / 1000,
      );
      expect(cues.length).toBe(id === "cultura-quitena" ? 6 : 5);
      expect(
        routeInstructions(
          "information",
          events.find((e) => e.id === id)!,
        ),
      ).toEqual(cues.map((cue) => cue.text));
      cues.forEach((cue, i) => {
        expect(starts.some((start) => Math.abs(start - cue.at) < 0.0001)).toBe(true);
        expect(navigationCueIndex(id, cue.at)).toBe(i);
        if (i) expect(navigationCueIndex(id, cue.at - 0.001)).toBe(i - 1);
      });
      expect(navigationCueIndex(id, 0)).toBe(0);
      expect(navigationCueIndex(id, 60)).toBe(cues.length - 1);
    });
  }
  it("resets to the new event's opening cue instead of reusing the previous index", () => {
    expect(navigationCueIndex("cultura-quitena", 18)).toBe(5);
    expect(navigationCueIndex("musica-en-vivo", 0)).toBe(0);
    expect(navigationCues["musica-en-vivo"]![0]!.text).not.toBe(
      navigationCues["cultura-quitena"]![0]!.text,
    );
  });
});
