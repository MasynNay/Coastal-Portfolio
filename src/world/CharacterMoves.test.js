import { beginMove, moves, movePose } from "./CharacterMoves";
import appearances from "./Appearances.json";
import sheets from "./SpriteSheets.json";
import { spriteFrame } from "./animation";
import { playerPose } from "./PlayerPose";

test.each(Object.keys(moves))(
  "%s uses real poses on every appearance, keeps its heading and lands on time",
  (name) => {
    for (const { character, id, asset } of appearances) {
      const effect = beginMove(name, character, id, 7, 100),
        sheet = sheets[effect.asset];
      expect(effect.asset).toBe(asset + "-board-trick");
      const cells = new Set(),
        facings = new Set();
      for (let dt = 0; dt < effect.duration; dt += 10) {
        const now = 100 + dt;
        expect(
          playerPose({
            abilityEffect: effect,
            worldTime: now,
            character,
            outfit: id,
          }),
        ).toBe(effect.asset);
        const pose = movePose(effect, now, sheet);
        const f = spriteFrame(sheet, pose.direction, true, pose.time);
        expect(f.column).toBeLessThan(sheet.cycleFrames);
        expect(pose.lift).toBeGreaterThanOrEqual(0);
        cells.add(f.column);
        facings.add(f.row);
        const reduced = movePose(effect, now, sheet, true);
        expect(reduced.rotation).toBe(0);
        expect(reduced.direction).toBe(7);
      }
      expect(cells.size).toBe(15);
      expect(facings.size).toBe(name === "spin" ? 8 : 1);
      expect(movePose(effect, 99 + effect.duration, sheet)).toMatchObject({
        direction: 7,
        lift: 0,
      });
      expect(movePose(effect, 100 + effect.duration, sheet)).toBeNull();
      expect(
        playerPose({
          abilityEffect: effect,
          worldTime: 100 + effect.duration,
          character,
          outfit: id,
        }),
      ).toBe(asset);
    }
  },
);
