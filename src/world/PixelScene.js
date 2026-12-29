import { drawNoFace } from "./NoFace";
import {
  drawRoundabout,
  drawPlayground,
  drawZiplineTrolley,
} from "./Playground";
import { drawClimber, seatPlacement } from "./PlaygroundPoses";
import { customLookForAsset } from "./CustomWardrobe";
import { ropeGrip } from "./RopeAnchors";
import {
  drawGroveLights,
  drawGroveSpirit,
  groveSpirits,
  groveTree,
} from "./ForestGrove";
import { drawWindSong } from "./WindStatue";
import { surfboard } from "./SurfRide";
import {
  drawSurfDeck,
  drawSurfShoulder,
  drawSurfTrail,
  surfBody,
  surfPresentation,
} from "./SurfPresentation";
import { skyBirds } from "./Sky";
import {
  beachSprites,
  castleWorkTime,
  drawCastleConstruction,
  drawFootprints,
  drawBeachActivities,
} from "./BeachScene";
import { imageSource } from "./ImageSource";
import { axolotlRaceMarker, raceView } from "./AxolotlRace";
import { drawRaceCourse } from "./RaceCourse";
import { restSpots } from "./RestSpots";
import { skateboard } from "./SkateRide";
import { fishSpecies } from "./Fish";
import { terrariumSpecies } from "./Bugs";
import { drawTricks, drawPassing } from "./TrickEffects";
import { bikes, bikeHeight } from "./Bikes";
import { glideSheets, glideVisual, glideCamera, drawSlipstream } from "./Glide";
import { isSand } from "./Coast";
import { movePose, drawContact, drawStride } from "./CharacterMoves";
import { createActorArt } from "./ActorArt";
import { tumblingPose } from "./Tumbling";
import { abilityActive, abilityColumn, characterAbility } from "./Abilities";
import { drawFishingLine } from "./FishingLine";
import { fishingPoseTime } from "./Fishing";
import { personHeight, animalHeight } from "./Movement";
import { createFootfalls, gaitTimeForSheet, runningContactLift } from "./Gait";
import { playerPose } from "./PlayerPose";
import { activityAsset, characterAsset } from "./Wardrobe";
import { authoredFrameTime, spriteFrame } from "./animation";
import { trampolineFrameTime } from "./TrampolineMotion";
import { drawWildlifeContact, wildlifePose } from "./WildlifeMotion";
import { createTownTerrain } from "./TownTerrain";
import { watercraft } from "./Harbor";
import { boardPose } from "./Riding";
import { drawActivities } from "./ActivityEffects";
import { townDecor, townProps, mailboxes, windfallTree } from "./TownLayout";
import {
  flightFrame,
  flightAppearance,
  flyDepartureMs,
  flyArrivalMs,
} from "./Fly";
import { roomBounds, buildingHeight } from "./WorldLayout";
import { artwork, createArtCache, drawSprite } from "./art";
import { buildings, residents, animals, characters } from "./config";

const jetSkiSeatHeights = [0.55, 0.45, 0.3, 0.45, 0.55, 0.45, 0.3, 0.45];
const humanIds = new Set(characters.map((character) => character.id));

// Emerald-inspired overhead renderer. Original artwork, shared movement and room secrets;
// no 3D models, skeletons, ray tracing or large model-view atlases are loaded here.
export function createCanvasScene(host, invalidate = () => {}) {
  let disposed = false;
  const canvas = document.createElement("canvas"),
    ctx = canvas.getContext("2d");
  canvas.setAttribute("aria-label", "Pixel-art portfolio village");
  canvas.tabIndex = 0;
  host.appendChild(canvas);
  const actorArt = createActorArt(artwork);
  const failures = new Map();
  const art = createArtCache({ prepare: actorArt.prepare }),
    pixels = new Map(),
    requested = new Map();
  const bugArt = new Set(terrariumSpecies.map((s) => s.art));
  const terrain = createTownTerrain(image);
  const settleFootfall = createFootfalls();
  const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  let saluting = null;
  let renderedLooks = {};
  let width = 1,
    height = 1,
    pixelRatio = 1,
    unit = 24,
    zoom = 0.68,
    townZoom = 0.68,
    roomZoom = 1,
    holdingFade = false,
    viewY = 0.55,
    room = null,
    focus = {
      x: 0,
      z: 9,
    },
    labels = [],
    flight = 0,
    flightMode = "in";
  const at = (x, z) => ({
    x: width / 2 + (x - focus.x) * unit,
    y: height * viewY + (z - focus.z) * unit,
  });
  function image(id) {
    if (disposed) return null;
    const version = artwork[id] ? imageSource(artwork[id]) : "";
    const cached = pixels.get(id);
    if (cached?.version === version) {
      pixels.delete(id);
      pixels.set(id, cached);
      return cached.image;
    }
    pixels.delete(id);
    const original = art.get(id),
      sheet = artwork[id];
    if (!original || !sheet) {
      const last = failures.get(id);
      if (
        sheet &&
        requested.get(id) !== version &&
        (!last || last.retry <= performance.now())
      ) {
        requested.set(id, version);
        art
          .load(id)
          .then(() => {
            failures.delete(id);
            if (!disposed) invalidate();
          })
          .catch((error) => {
            if (!disposed) {
              const delay = Math.min(30000, (last?.delay || 500) * 2);
              failures.set(id, { delay, retry: performance.now() + delay });
              if (!last) console.error(error);
            }
          })
          .finally(() => {
            // An evicted image must be loadable again on the next visit.
            if (requested.get(id) === version) requested.delete(id);
          });
      }
      return null;
    }
    if (sheet.native || sheet.pixelArt || !sheet.cw) {
      // Native character/vehicle art belongs only to the bounded art cache.
      // A second permanent reference here would defeat its memory limit.
      return original;
    }
    // Build each frame independently at half its prepared size. The previous quarter-size
    // pass discarded facial detail, then stretched those coarse pixels across the screen.
    const factor = sheet.cw ? 0.5 : 0.22;
    const c = document.createElement("canvas");
    c.width = Math.round(original.width * factor);
    c.height = Math.round(original.height * factor);
    const cctx = c.getContext("2d");
    if (sheet.cw) {
      const frame = document.createElement("canvas");
      frame.width = sheet.cw;
      frame.height = sheet.ch;
      const frameCtx = frame.getContext("2d", {
        willReadFrequently: true,
      });
      for (let row = 0; row < (sheet.rows || 8); row++)
        for (let column = 0; column < (sheet.columns || 4); column++) {
          frameCtx.clearRect(0, 0, frame.width, frame.height);
          frameCtx.drawImage(
            original,
            column * sheet.cw,
            row * sheet.ch,
            sheet.cw,
            sheet.ch,
            0,
            0,
            sheet.cw,
            sheet.ch,
          );
          cctx.drawImage(
            frame,
            0,
            0,
            sheet.cw,
            sheet.ch,
            column * sheet.cw * factor,
            row * sheet.ch * factor,
            sheet.cw * factor,
            sheet.ch * factor,
          );
        }
    } else cctx.drawImage(original, 0, 0, c.width, c.height);
    pixels.set(id, { version, image: c });
    // Only small converted legacy atlases need this additional cache.
    while (pixels.size > 24) pixels.delete(pixels.keys().next().value);
    return c;
  }
  function drawRestSpot(spot, state) {
    const seated = state.rest?.id === spot.id,
      p = at(spot.x, spot.z);
    ctx.save();
    ctx.translate(p.x, p.y);
    if (seated) ctx.rotate(state.rest.rock || 0);
    ctx.translate(-p.x, -p.y);
    sprite(spot.art, spot.x, spot.z, spot.h, 0, false, state.worldTime);
    if (seated) {
      const height = personHeight(state.character);
      const seat = seatPlacement(
        spot.x + spot.seatX,
        spot.z + spot.seatZ,
        height,
        spot.direction,
      );
      sprite(
        activityAsset(state.character, state.outfit, "water-ride", artwork),
        seat.x,
        seat.z,
        height,
        spot.direction,
        false,
        0,
      );
    }
    ctx.restore();
  }
  function drawSurfer(entry, state) {
    const ride = entry.ride;
    if (!ride) {
      sprite("surfboard", entry.x, entry.z, 2.6, 6);
      return;
    }
    const pose = surfPresentation(ride);
    const contact = at(entry.x, entry.z);
    drawSurfTrail(ctx, at, unit, ride);
    drawSurfShoulder(ctx, contact, unit, ride, pose);
    if (pose.step <= 0.45)
      drawSurfDeck(ctx, image("surfboard"), contact, unit, pose);
    const body = surfBody(
      entry.id,
      entry.player ? state.outfit : entry.outfit,
      ride,
      pose,
      artwork,
    );
    sprite(
      body.asset,
      entry.x,
      entry.z,
      personHeight(entry.id),
      pose.direction,
      body.moving,
      body.time,
      pose.step > 0.45 ? 0 : pose.deckLift,
      true,
      pose.trick == null && pose.step === 0
        ? { rotate: (ride.turn || 0) * 0.065 }
        : null,
    );
  }
  function sprite(
    id,
    x,
    z,
    h,
    d = 0,
    moving = false,
    time = 0,
    lift = 0,
    human = false,
    motion = null,
    base,
  ) {
    let resolved = actorArt.resolve(id, image, base);
    if (!resolved && id.startsWith("goose-") && id.endsWith("-swim")) {
      resolved = actorArt.resolve(id.slice(0, -5), image);
    }
    if (!resolved) return;
    id = resolved.id;
    const img = resolved.image;
    let sheet = resolved.sheet;
    if (resolved.still) {
      moving = false;
      time = 0;
    }
    if (sheet.action === "fish" && !sheet.illustratedRod && !sheet.rootAligned)
      sheet = { ...sheet, bodyOnly: true };
    if (
      saluting &&
      image(saluting.asset) &&
      id !== saluting.asset &&
      (id === saluting.base || id.startsWith(saluting.base + "-"))
    ) {
      const frame = spriteFrame(sheet, d, moving, time),
        index = frame.row * (sheet.columns || 1) + frame.column,
        baseline = sheet.baselines?.[index] ?? sheet.footY,
        head =
          sheet.headTops?.[index] ??
          sheet.labelTop ??
          baseline - sheet.bodyHeight,
        raise = lift + h * ((baseline - head) / sheet.bodyHeight - 1),
        split = at(x, z).y - unit * (raise + h * 0.45);
      // Keep the real mount and lower body below the waist, with one raised-arm
      // torso above it. This avoids standing on water or drawing two riders.
      const current = saluting;
      saluting = null;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, split, width, height - split);
      ctx.clip();
      sprite(id, x, z, h, d, moving, time, lift, human);
      ctx.restore();
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, width, split);
      ctx.clip();
      sprite(current.asset, x, z, h, 0, true, current.elapsed, raise, false);
      ctx.restore();
      saluting = current;
      return;
    }
    if (human) time = gaitTimeForSheet(sheet, time);
    const p = at(x, z);
    p.y -= lift * unit;
    const scaled =
      sheet.native || sheet.pixelArt
        ? sheet
        : sheet.cw
          ? {
              ...sheet,
              cw: sheet.cw * 0.5,
              ch: sheet.ch * 0.5,
            }
          : sheet;
    ctx.save();
    ctx.imageSmoothingEnabled = !sheet.pixelArt;
    ctx.imageSmoothingQuality = "high";
    // Keep animation origins smooth in CSS space. The shared sprite renderer
    // aligns pixel art to the physical-pixel grid of the high-density canvas.
    const precise = !!motion || (!!sheet.smooth && (human || sheet.native));
    drawSprite(
      ctx,
      img,
      scaled,
      precise ? p.x : Math.round(p.x),
      precise ? p.y : Math.round(p.y),
      Math.round(
        h * unit * (sheet.bodyHeight ? sheet.ch / sheet.bodyHeight : 1),
      ),
      d,
      moving,
      time,
      motion,
      pixelRatio,
      customLookForAsset(id, renderedLooks),
    );
    ctx.restore();
  }
  // Use the endpoint in the actual illustrated frame. Drawing another pole
  // over these fishing sheets caused the doubled-rod appearance.
  function fishingTip(actor, elapsed) {
    const id = playerPose(actor),
      sheet = artwork[id];
    if (!sheet?.rodTips) return null;
    const frame = spriteFrame(
      sheet,
      actor.direction,
      true,
      fishingPoseTime(sheet, elapsed, actor.fishingPhase),
    );
    const index = frame.row * sheet.columns + frame.column,
      tip = sheet.rodTips[index];
    if (!tip) return null;
    const p = at(actor.x ?? actor.position.x, actor.z ?? actor.position.z),
      scale = (personHeight(actor.character) * unit) / sheet.bodyHeight;
    return {
      x:
        p.x +
        (tip[0] - (sheet.anchors?.[index] ?? sheet.cw / 2)) *
          scale *
          (frame.flip ? -1 : 1),
      y: p.y + (tip[1] - sheet.footY) * scale,
    };
  }
  function drawWatercraft(entry, state) {
    const { craft, ride, driver } = entry,
      time = state.rideTime ?? state.worldTime,
      direction = ride?.direction ?? 0;
    const p = at(entry.x, entry.z),
      moving = !!ride?.moving;
    const angle = (direction * Math.PI) / 4;
    ctx.save();
    ctx.strokeStyle = "#d1f5f0aa";
    ctx.lineWidth = Math.max(1, unit * 0.035);
    if (moving || ride?.splash != null)
      for (let i = 0; i < 3; i++) {
        const t = ride?.splash ?? (time / 800 + i / 3) % 1,
          reach = 0.5 + t * 1.7;
        const wake = at(
          entry.x - Math.sin(angle) * reach,
          entry.z - Math.cos(angle) * reach,
        );
        ctx.globalAlpha = (1 - t) * 0.65;
        ctx.beginPath();
        ctx.ellipse(
          wake.x,
          wake.y - unit * 0.3,
          unit * (0.25 + t * 0.8),
          unit * (0.1 + t * 0.2),
          0,
          0,
          Math.PI * 2,
        );
        ctx.stroke();
      }
    ctx.globalAlpha = 1;
    const lift = (ride?.lift || 0) + Math.sin(time / 450) * 0.025;
    ctx.translate(p.x, p.y - unit * lift);
    ctx.rotate(ride?.spin || 0);
    ctx.translate(-p.x, -p.y);
    sprite(craft.art, entry.x, entry.z, craft.h, direction, true, time);
    if (ride) {
      ctx.save();
      if (driver.deck != null) {
        const bottom = p.y - unit * driver.deck;
        ctx.beginPath();
        ctx.rect(
          p.x - unit * 4,
          p.y - unit * 7,
          unit * 8,
          bottom - (p.y - unit * 7),
        );
        ctx.clip();
      }
      sprite(
        activityAsset(
          ride.driver || state.character,
          (ride.driver || state.character) === state.character
            ? state.outfit
            : state.residents?.find((r) => r.id === ride.driver)?.outfit,
          "water-ride",
          artwork,
        ),
        entry.x + driver.x,
        entry.z,
        driver.body,
        direction,
        true,
        time,
        driver.lift,
      );
      ctx.restore();
    }
    ctx.restore();
  }
  // Board surfaces and planted feet stay together. A skateboard kickflip turns
  // only the deck; wakeboard flips rotate the rider and board together.
  function drawBoard(entry, state) {
    const p = at(entry.x, entry.z),
      ride = entry.ride;
    ctx.save();
    ctx.translate(p.x, p.y - (ride?.lift || 0) * unit);
    ctx.rotate(entry.wake ? ride?.spin || 0 : 0);
    ctx.translate(-p.x, -p.y);
    ctx.save();
    if (!entry.wake && ride?.deckFlip) {
      ctx.translate(p.x, p.y - unit * 0.15);
      const edge = Math.cos(ride.deckFlip);
      ctx.scale(1, Math.sign(edge || 1) * Math.max(0.14, Math.abs(edge)));
      ctx.translate(-p.x, -p.y + unit * 0.15);
    }
    sprite(
      entry.wake ? "wakeboard" : "skateboard",
      entry.x,
      entry.z,
      entry.wake ? 0.95 : 0.85,
      ride?.direction ?? (entry.wake ? 0 : 2),
      !!ride,
      state.rideTime ?? state.worldTime,
    );
    ctx.restore();
    if (ride) {
      const outfit = entry.player ? state.outfit : entry.outfit;
      image(activityAsset(entry.id, outfit, "board-trick", artwork));
      image(activityAsset(entry.id, outfit, "wake-ride", artwork));
      const pose = boardPose(
        entry.id,
        ride,
        entry.wake,
        state.rideTime ?? state.worldTime,
        artwork,
        outfit,
      );
      sprite(
        pose.asset,
        entry.x,
        entry.z,
        personHeight(entry.id),
        ride.direction,
        pose.moving,
        pose.time,
        entry.wake ? 0.16 : 0.13,
        true,
      );
    }
    ctx.restore();
  }
  function drawPraise(state) {
    const praise = state.oceanPraise;
    if (!praise) return;
    ctx.save();
    ctx.globalAlpha = praise.fade;
    for (let i = 0; i < 7; i++) {
      const a = (i * Math.PI * 2) / 7,
        p = {
          x: praise.x + Math.cos(a) * 2.4,
          z: praise.z + Math.sin(a) * 1.3,
        };
      sprite(
        fishSpecies[i * 3].art,
        p.x,
        p.z,
        0.8,
        i % 2 ? 2 : 6,
        true,
        state.worldTime,
        0.1 + Math.sin(praise.age / 160 + i) * 0.08,
      );
      const atp = at(p.x, p.z);
      ctx.strokeStyle = "#c4f2f3aa";
      ctx.beginPath();
      ctx.ellipse(atp.x, atp.y, unit * 0.45, unit * 0.12, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (praise.speaking) {
      const p = at(praise.x, praise.z - 2.2);
      ctx.font = "600 14px system-ui";
      ctx.textAlign = "center";
      ctx.fillStyle = "#f0f4df";
      ctx.beginPath();
      ctx.roundRect(p.x - 83, p.y - 27, 166, 35, 10);
      ctx.fill();
      ctx.fillStyle = "#173c45";
      ctx.fillText("we worship thee", p.x, p.y - 5);
    }
    ctx.restore();
  }
  function rect(x, z, w, h, color) {
    const p = at(x, z);
    ctx.fillStyle = color;
    ctx.fillRect(
      Math.round(p.x),
      Math.round(p.y),
      Math.ceil(w * unit),
      Math.ceil(h * unit),
    );
  }
  function draw(state, time) {
    art.beginFrame();
    renderedLooks = state.customLooks || {};
    const saluteBase = characterAsset(state.character, state.outfit);
    saluting = state.salute
      ? {
          base: saluteBase,
          asset: saluteBase + "-salute",
          elapsed: state.salute.elapsed,
        }
      : null;
    room = state.room;
    zoom = room ? roomZoom : townZoom;
    // Zooming all the way out frames the entire island rather than cutting off
    // the far fence. Close views continue to follow the controlled character.
    const overview = room ? 0 : Math.max(0, Math.min(1, (0.45 - zoom) / 0.2));
    viewY = 0.55 - overview * 0.05;
    const cameraPosition =
      abilityActive(state.abilityEffect, state.worldTime) &&
      state.abilityEffect.kind === "glide"
        ? state.abilityEffect
        : state.position;
    focus = {
      x: cameraPosition.x * (1 - overview),
      z: (cameraPosition.z - 1) * (1 - overview) + 0.5 * overview,
    };
    unit =
      (room
        ? Math.max(13, Math.min(width / 27, height / 22))
        : Math.max(width < 600 ? 28 : 13, Math.min(width / 25, height / 17))) *
      zoom;
    const glide = state.salute
      ? null
      : glideVisual(state.abilityEffect, state.worldTime);
    if (glide)
      ({ focus, unit } = glideCamera(
        focus,
        unit,
        width,
        height,
        viewY,
        glide,
        personHeight(state.character),
      ));
    if (state.axolotlRace) {
      // Frame all five lanes on phones and wide monitors without overwriting
      // the visitor's normal zoom preference. The pier view returns afterward.
      focus = { x: raceView.x, z: raceView.z };
      viewY = 0.55;
      unit = Math.max(
        1,
        Math.min(
          (width - 32) / raceView.width,
          (height - (height < 600 ? 220 : 300)) / raceView.height,
        ),
      );
    }
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = room ? "#38485a" : "#86b969";
    ctx.fillRect(0, 0, width, height);
    labels = [];
    const sceneSprites = [];
    if (room) {
      // Clip all floor/art to the room. Negative modulo used to place alternating
      // seams at x=-13.5, outside the room, leaving stray pixels in the gray margin.
      ctx.save();
      ctx.beginPath();
      const edge = at(-roomBounds.halfWidth, roomBounds.back);
      ctx.rect(
        edge.x,
        edge.y,
        roomBounds.halfWidth * 2 * unit,
        (roomBounds.front - roomBounds.back) * unit,
      );
      ctx.clip();
      // A broad walkable floor surrounds the original interior art. Keep its true aspect
      // ratio instead of squeezing every source image into the same narrow rectangle.
      rect(
        -roomBounds.halfWidth,
        roomBounds.back,
        roomBounds.halfWidth * 2,
        roomBounds.front - roomBounds.back,
        "#a88760",
      );
      for (let z = roomBounds.back; z < roomBounds.front; z += 0.65) {
        rect(
          -roomBounds.halfWidth,
          z,
          roomBounds.halfWidth * 2,
          0.035,
          "#8d6c4b",
        );
        for (let x = -12; x < 12; x += 3)
          rect(
            x + (((Math.round(z / 0.65) % 2) + 2) % 2) * 1.5,
            z,
            0.025,
            0.65,
            "#95724f",
          );
      }
      const id = "interior-" + room;
      const img = image(id);
      if (img) {
        const p = at(-12.5, roomBounds.back);
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(
          img,
          p.x,
          p.y,
          25 * unit,
          (25 * unit * img.height) / img.width,
        );
      }
      rect(-12.5, roomBounds.back, 0.18, 20, "#5b5b60");
      rect(12.32, roomBounds.back, 0.18, 20, "#5b5b60");
      ctx.restore();
    } else {
      terrain.draw(ctx, at, unit, time);
      drawFootprints(ctx, at, unit, state);
      sceneSprites.push(...beachSprites(state));
      if (state.axolotlRace) drawRaceCourse(ctx, at, unit, time);
      for (const b of buildings) {
        sceneSprites.push({
          art: "building-" + b.id,
          x: b.x,
          z: b.z + 3.1,
          h: buildingHeight(b),
          building: true,
        });
        const p = at(b.x, b.z + 2.8 - buildingHeight(b));
        labels.push({
          id: b.id,
          title: b.title,
          x: p.x,
          y: p.y,
          visible: p.x > 0 && p.x < width && p.y > 24 && p.y < height,
        });
      }
    }

    const sprites = sceneSprites;
    if (!room)
      for (const [art, x, z, h] of [
        ...townDecor,
        [
          axolotlRaceMarker.art,
          axolotlRaceMarker.x,
          axolotlRaceMarker.z,
          axolotlRaceMarker.h,
        ],
        ...townProps.map((p) => ["town-" + p.id, p.x, p.z, p.h]),
      ])
        if (artwork[art])
          sprites.push({
            art,
            x:
              state.treeShake &&
              state.treeShake.x === x &&
              state.treeShake.z === z
                ? x +
                  Math.sin((state.worldTime - state.treeShake.started) / 40) *
                    0.12
                : x,
            z: art.includes("boat") ? z + Math.sin(time / 1200 + x) * 0.06 : z,
            h:
              state.grove && x === groveTree.x && z === groveTree.z
                ? h * (1 + state.grove.growth * 0.72)
                : h,
          });
    if (!room) {
      // The mask peeks out on the right. The actual tree still covers the robe.
      const peek = (1 - Math.cos(state.worldTime / 1250)) / 2;
      sprites.push({
        art: "no-face",
        x: state.noFace?.x ?? windfallTree.x + 0.84 + peek * 0.9,
        z: state.noFace?.z ?? windfallTree.z + 0.14,
        sortZ:
          state.noFace && !state.noFace.returning
            ? state.noFace.z
            : windfallTree.z - 0.01,
        noFace: true,
        h: 1.85,
      });
      for (const spirit of state.groveVisible ? groveSpirits(state.grove) : [])
        sprites.push({ ...spirit, groveSpirit: true });

      for (const r of state.residents || residents)
        if (
          r.id !== state.character &&
          r.id !== state.playground?.partner?.id &&
          !state.npcPlaygrounds?.some(
            (p) => p.resident.id === r.id || p.partner?.id === r.id,
          ) &&
          !r.room &&
          !r.hidden
        )
          sprites.push({
            ...r,
            art: r.frog
              ? "trick-frog"
              : playerPose({
                  character: r.id,
                  outfit: r.outfit,
                  surfing: r.surfing,
                  action: r.action,
                  grove: r.outing === "grove" ? state.grove : null,
                  bikeRide: r.bike ? { id: r.bike, phase: "riding" } : null,
                }),
            h: r.frog ? 0.95 : personHeight(r.id),
            moving: r.frog || r.moving || !!r.action || r.playerFrame != null,
            time: r.frog
              ? state.worldTime
              : r.playerFrame != null
                ? authoredFrameTime(
                    artwork[
                      activityAsset(r.id, r.outfit, "board-trick", artwork)
                    ],
                    r.playerFrame,
                  )
                : r.time,
            lift: r.bounce || 0,
            motion: r.bike && r.bikeBank ? { rotate: r.bikeBank } : null,
          });
      for (const a of state.animals || animals) {
        const base = a.art || (a.kind === "dog" ? a.id : "duck");
        const swimming = base + "-swim";
        const motion = reduceMotion?.matches
          ? null
          : wildlifePose(a, state.worldTime);
        sprites.push({
          ...a,
          art: a.inWater && artwork[swimming] ? swimming : base,
          h: animalHeight(a),
          moving: motion?.animate ?? a.moving,
          motion,
        });
      }
    }
    if (!room)
      for (const b of bikes) {
        if (
          (state.bikeRide?.phase === "riding" && state.bikeRide.id === b.id) ||
          state.residents?.some(
            (r) => r.id !== state.character && r.bike === b.id,
          )
        )
          continue;
        sprites.push({
          ...b,
          h: bikeHeight,
          direction: state.bikeParking?.[b.id] ?? 6,
          moving: false,
        });
      }
    const playerDance = state.grove?.rider ? null : state.grove;
    const costume = playerPose({ ...state, grove: playerDance });
    // Warm only the currently selected action. Launch, orbit, landing and
    // the returning body must survive the same frame's cache eviction pass.
    image(saluteBase);
    const ability = characterAbility(
      state.character,
      state.outfit,
      state.surfing,
    );
    if (ability?.kind === "glide") {
      for (const id of glideSheets) image(id);
    } else if (ability?.asset) image(ability.asset);
    if (flight > time) image("duck-flight");
    if (artwork[costume]?.action === "walk") {
      if (artwork[costume + "-run"]) image(costume + "-run");
      if (artwork[costume + "-conduct"]) image(costume + "-conduct");
    }
    image(saluteBase + "-salute");
    image(saluteBase + "-board-trick");
    const move = state.salute
      ? null
      : movePose(
          state.abilityEffect,
          state.worldTime,
          artwork[costume],
          reduceMotion?.matches,
        );
    const tumble = tumblingPose(state.abilityEffect, state.worldTime);
    const cycling = state.bikeRide?.phase === "riding";
    const acting =
      abilityActive(state.abilityEffect, state.worldTime) &&
      !!state.abilityEffect.asset;
    const waterRide =
      state.waterRide && !state.waterRide.done ? state.waterRide : null;
    if (!room)
      for (const craft of watercraft) {
        const ride =
          (waterRide?.craftId || waterRide?.id) === craft.id
            ? waterRide
            : craft.id === "boat"
              ? state.residentBoat
              : null;
        const heading = ride?.direction ?? 0;
        const body = personHeight(ride?.driver || state.character) * 0.9;
        const cockpit = craft.cockpit?.[heading];
        const driver = {
          x: cockpit?.x ?? -Math.sin((heading * Math.PI) / 4) * 0.12,
          deck: cockpit?.deck,
          body,
          lift: cockpit
            ? cockpit.deck - body * 0.36
            : jetSkiSeatHeights[heading],
        };
        sprites.push({
          id: ride ? ride.driver || state.character : craft.id,
          watercraft: true,
          craft,
          ride,
          driver,
          x: ride?.x ?? craft.x,
          z: ride?.z ?? craft.z,
          h: driver.body + driver.lift,
          lift: ride?.lift || 0,
          player:
            !!ride && (ride.driver || state.character) === state.character,
        });
      }
    const surfer =
      state.surfRide && !state.surfRide.done ? state.surfRide : null;
    const currentSurf = surfer || state.residentSurf;
    if (!room)
      sprites.push({
        id: surfer ? state.character : currentSurf?.rider || "surfboard",
        outfit: currentSurf?.outfit,
        surfboard: true,
        ride: currentSurf,
        x: currentSurf?.x ?? surfboard.x,
        z: currentSurf?.z ?? surfboard.z,
        h: currentSurf
          ? personHeight(currentSurf.rider || state.character)
          : 2.4,
        player: !!surfer,
      });
    const skateRide =
      state.skateRide && !state.skateRide.done ? state.skateRide : null;
    const currentSkate = skateRide || state.residentSkate;
    if (!room) {
      sprites.push({
        id: skateRide ? state.character : currentSkate?.rider || "skateboard",
        outfit: currentSkate?.outfit,
        board: true,
        ride: currentSkate,
        x: currentSkate?.x ?? skateboard.x,
        z: currentSkate?.z ?? skateboard.z,
        h: personHeight(currentSkate?.rider || state.character),
        lift: currentSkate?.lift || 0,
        player: !!skateRide,
      });
      const tow = waterRide?.wakeboarder ? waterRide : state.residentBoat;
      const guest = tow?.wakeboarder;
      if (guest) {
        const a = at(tow.x, tow.z);
        const outfit =
          guest.id === state.character
            ? state.outfit
            : state.residents?.find((r) => r.id === guest.id)?.outfit;
        const pose = boardPose(
          guest.id,
          guest,
          true,
          state.rideTime ?? state.worldTime,
          artwork,
          outfit,
        );
        const b = ropeGrip(
          at,
          unit,
          {
            ...guest,
            asset: pose.asset,
            height: personHeight(guest.id),
            moving: pose.moving,
            time: pose.time,
            bodyLift: 0.16,
          },
          artwork,
        );
        ctx.save();
        ctx.strokeStyle = "#e8e5b9";
        ctx.lineWidth = Math.max(1, unit * 0.03);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y - unit * 0.3);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.restore();
        sprites.push({
          ...guest,
          outfit: state.residents?.find((r) => r.id === guest.id)?.outfit,
          board: true,
          wake: true,
          ride: guest,
          h: personHeight(guest.id),
          player: guest.id === state.character,
        });
      }
    }
    if (!room)
      for (const spot of restSpots)
        sprites.push({
          ...spot,
          restSpot: true,
          player: state.rest?.id === spot.id,
        });
    if (!waterRide && !skateRide && !surfer && !state.rest && !state.playground)
      sprites.push({
        id: state.character,
        ...state.position,
        art: costume,
        // In the air the character clears the furniture and roof layers.
        sortZ: glide || move ? Infinity : undefined,
        h: personHeight(state.character),
        direction: state.salute
          ? 0
          : (move?.direction ??
            glide?.direction ??
            (acting ? state.abilityEffect.direction : state.direction)),
        lift: move?.lift ?? glide?.lift ?? tumble?.lift ?? 0,
        moving:
          !!state.salute ||
          acting ||
          state.moving ||
          !!state.action ||
          state.surfing ||
          playerDance?.playerFrame != null ||
          !!state.beach?.building,
        time: move
          ? move.time
          : playerDance?.playerFrame != null
            ? authoredFrameTime(artwork[costume], playerDance.playerFrame)
            : state.salute
              ? cycling
                ? state.bikeRide.time
                : state.surfing
                  ? 0
                  : state.salute.elapsed
              : state.beach?.building
                ? castleWorkTime(artwork[costume], state.beach.building)
                : cycling
                  ? state.bikeRide.time
                  : glide
                    ? glide.frame * artwork[costume].frameMs
                    : acting
                      ? abilityColumn(state.abilityEffect, state.worldTime) *
                        artwork[costume].frameMs
                      : state.action === "fish"
                        ? fishingPoseTime(
                            artwork[costume],
                            state.fishingElapsed,
                            state.fishingPhase,
                          )
                        : state.action || state.surfing
                          ? time
                          : state.gaitTime,
        player: true,
        motion: move
          ? { rotate: move.rotation, pivot: 0.46 }
          : glide?.bank && !reduceMotion?.matches
            ? { rotate: glide.bank, pivot: 0.7 }
            : cycling && state.bikeRide.bank
              ? { rotate: state.bikeRide.bank }
              : null,
      });
    if (!room) {
      // Some illustrated doors are inset above the building's bottom edge.
      // Their mailboxes keep the real doorway position but paint in front of
      // their own home, so the facade cannot swallow the entire mailbox.
      for (const box of mailboxes) {
        const home = buildings.find((b) => b.id === box.home);
        sprites.push({ ...box, sortZ: Math.max(box.z, home.z + 3.2) });
      }
    }
    const personUnit = unit;
    const playgroundByArt = new Map();
    for (const play of [
      ...(state.npcPlaygrounds || []),
      ...(state.playground ? [state.playground] : []),
    ]) {
      const key = "town-" + play.id;
      if (["roundabout", "swings"].includes(play.id)) {
        const riders = [...(playgroundByArt.get(key)?.riders || []), play];
        playgroundByArt.set(key, { ...play, riders });
      } else playgroundByArt.set(key, play);
    }
    for (const a of sprites.sort((a, b) => {
      const depth = (p) => {
        if (p.sortZ !== undefined) return p.sortZ;
        if (p.building) return p.z;
        const door = buildings.find(
          (b) => Math.abs(p.x - b.x) < 0.95 && p.z > b.z + 0.2 && p.z < b.z + 5,
        );
        return door ? door.z + 3.15 : p.z;
      };
      return depth(a) - depth(b);
    }))
      if (!a.hidden && (!a.player || flight <= time))
        if (a.groveSpirit)
          drawGroveSpirit(ctx, at, unit, image("totoro-grove"), a);
        else if (a.noFace && state.noFace)
          drawNoFace(
            ctx,
            at,
            unit,
            state.noFace,
            state,
            () => sprite(a.art, a.x, a.z, a.h),
            personHeight(state.character),
          );
        else if (a.art === "town-roundabout" && !playgroundByArt.has(a.art))
          drawRoundabout(ctx, at, unit, a, 0);
        else if (a.art === "town-zipline" && !playgroundByArt.has(a.art)) {
          sprite(a.art, a.x, a.z, a.h);
          drawZiplineTrolley(ctx, at, unit, { ...a, id: "zipline" });
        } else if (playgroundByArt.has(a.art))
          drawPlayground(
            ctx,
            at,
            unit,
            playgroundByArt.get(a.art),
            () => sprite(a.art, a.x, a.z, a.h, 0, false, state.worldTime),
            (pose, player, ride) => {
              const play = ride || playgroundByArt.get(a.art);
              const actor = player
                ? play.resident || { id: state.character, outfit: state.outfit }
                : play.partner;
              if (!actor) return;
              const { id, outfit } = actor;
              const climbingAsset = activityAsset(id, outfit, "climb", artwork);
              const climbingImage = image(climbingAsset);
              if (pose.climbing || pose.celebrating || pose.hanging) {
                if (
                  drawClimber(
                    ctx,
                    climbingImage,
                    artwork[climbingAsset],
                    at(pose.x, pose.z),
                    personHeight(id) * personUnit,
                    pose,
                    customLookForAsset(climbingAsset, state.customLooks),
                  )
                )
                  return;
              }
              const asset = activityAsset(
                id,
                outfit,
                pose.trampolineFrame != null
                  ? "board-trick"
                  : pose.crouch
                    ? "board-trick"
                    : pose.seated
                      ? "water-ride"
                      : "walk",
                artwork,
              );
              const ground = at(pose.x, pose.z);
              const height = personHeight(id);
              const seat = seatPlacement(
                pose.x,
                pose.z,
                height,
                pose.direction,
                pose.seated ? (pose.seatWeight ?? 1) : 0,
              );
              ctx.save();
              const pivotY =
                ground.y - (pose.lift + personHeight(id) * 0.5) * personUnit;
              ctx.translate(ground.x, pivotY);
              ctx.rotate(pose.rotation || 0);
              ctx.scale(pose.spinScale || 1, 1);
              ctx.translate(-ground.x, -pivotY);
              sprite(
                asset,
                seat.x,
                seat.z,
                height,
                pose.direction,
                pose.trampolineFrame != null || pose.crouch || !!pose.moving,
                pose.trampolineFrame != null
                  ? trampolineFrameTime(artwork[asset], pose.trampolineFrame)
                  : pose.crouch
                    ? authoredFrameTime(artwork[asset], 1)
                    : state.worldTime,
                pose.lift,
                true,
              );
              ctx.restore();
            },
            image,
          );
        else if (a.restSpot) drawRestSpot(a, state);
        else if (a.watercraft) drawWatercraft(a, state);
        else if (a.board) drawBoard(a, state);
        else if (a.surfboard) drawSurfer(a, state);
        else if (a.castle) drawCastleConstruction(ctx, at, unit, a, sprite);
        else {
          const human = humanIds.has(a.id);
          const pose = human
            ? settleFootfall(a, artwork[a.art], state.worldTime)
            : a;
          const runLift = reduceMotion?.matches
            ? 0
            : runningContactLift(
                artwork[pose.art],
                pose.moving,
                pose.time,
                a.h,
              );
          const motion = a.motion;
          if (a.player && (glide || move)) {
            if (glide && !reduceMotion?.matches)
              drawSlipstream(
                ctx,
                at,
                unit,
                state.abilityEffect,
                state.worldTime,
                glide,
              );
            const impact =
              glide?.phase === "landing" && !reduceMotion?.matches
                ? Math.max(
                    0,
                    1 -
                      (state.abilityEffect.duration +
                        state.abilityEffect.started -
                        state.worldTime) /
                        220,
                  )
                : move?.impact;
            drawContact(ctx, at(a.x, a.z), unit, a.h, a.lift, impact);
          }
          if (!human && a.motion)
            drawWildlifeContact(ctx, at(a.x, a.z), unit, a, a.motion);
          if (human && ["walk", "run"].includes(artwork[pose.art]?.action)) {
            const ground = at(a.x, a.z);
            if (
              !room &&
              a.moving &&
              artwork[pose.art].action === "run" &&
              !reduceMotion?.matches
            )
              drawStride(ctx, ground, unit, pose, isSand(a.x, a.z));
            // A small contact shadow keeps the feet anchored to the terrain
            // through the drawn stride, especially on stone paths.
            ctx.fillStyle = `rgba(24, 47, 50, ${0.48 - runLift * 1.5})`;
            ctx.beginPath();
            ctx.ellipse(
              ground.x,
              ground.y + unit * 0.025,
              a.h * unit * 0.21,
              a.h * unit * 0.062,
              0,
              0,
              Math.PI * 2,
            );
            ctx.fill();
          }
          ctx.save();
          // Match the turf-roof cottage's saturated source colors to the town's
          // softer grass and stone, without replacing its recognizable drawing.
          if (a.art === "building-skills")
            ctx.filter = "saturate(.82) brightness(.96)";
          if (a.art?.startsWith("town-") && !human)
            ctx.filter = "saturate(.88) brightness(.97)";
          sprite(
            pose.art,
            a.x + (motion?.offsetX || 0),
            a.z,
            a.h,
            pose.direction || 0,
            pose.moving,
            pose.time ?? time,
            (a.lift || 0) +
              runLift +
              (motion?.lift || 0) +
              (a.player ? playerDance?.bounce || 0 : 0),
            human,
            motion,
            a.player ? saluteBase : undefined,
          );
          ctx.restore();
        }
    if (!room) {
      for (const bird of skyBirds(
        state.skyTime ?? state.worldTime,
        state.position,
      ))
        sprite(
          bird.art,
          bird.x,
          bird.z,
          bird.h,
          bird.direction,
          true,
          bird.time,
          bird.lift,
        );
      drawGroveLights(ctx, at, unit, state.grove);
      drawPraise(state);
      drawBeachActivities(ctx, at, unit, state, sprite);
    }
    drawWindSong(ctx, at, unit, state, personHeight(state.character));
    drawPassing(ctx, width, height, state.night, time);
    drawTricks(ctx, at, unit, state.npcTricks, personHeight);
    ctx.save();
    ctx.font = "500 11px system-ui";
    ctx.textAlign = "center";
    const paintName = (name, p, y) => {
      const w = ctx.measureText(name).width + 14;
      ctx.fillStyle = "#122b30cc";
      ctx.beginPath();
      ctx.roundRect(p.x - w / 2, y - 12, w, 19, 6);
      ctx.fill();
      ctx.fillStyle = "#edf3e6";
      ctx.fillText(name, p.x, y + 1);
    };
    for (const a of sprites) {
      const person = characters.find(
        (c) => c.id === (a.restSpot && a.player ? state.character : a.id),
      );
      if (
        !person ||
        a.building ||
        a.hidden ||
        (a.player && (flight > time || glide || move))
      )
        continue;
      const name = person.name,
        p = at(a.x + (a.driver?.x ?? 0), a.z),
        sheet = artwork[a.art],
        // A child sits higher on the full-size rental. Keep their name above
        // the actual head instead of placing it at their standing height.
        labelHeight =
          sheet?.labelTop != null
            ? (a.h * (sheet.footY - sheet.labelTop)) / sheet.bodyHeight
            : a.h,
        y = p.y - unit * (labelHeight + (a.lift || 0)) - 8;
      paintName(name, p, y);
    }
    // Equipment riders are rendered with their toys, not in the normal
    // resident list. Their nameplates still follow the actual seat or rung.
    for (const play of [...playgroundByArt.values()].flatMap(
      (p) => p.riders || [p],
    )) {
      for (const [actor, pose] of [
        [play.resident?.id || state.character, play.player],
        [play.partner?.id, play.guest],
      ]) {
        const person = characters.find((c) => c.id === actor);
        if (!person || !pose) continue;
        const point = at(pose.x, pose.z);
        const height = personHeight(actor) * (pose.seated ? 0.75 : 1.05);
        paintName(
          person.name,
          point,
          point.y - unit * (height + (pose.lift || 0)) - 8,
        );
      }
    }
    ctx.restore();
    drawActivities(ctx, at, unit, state, reduceMotion?.matches);
    if (!room)
      for (const resident of state.residents || []) {
        if (
          resident.id !== state.character &&
          resident.action === "fish" &&
          !resident.hidden &&
          !resident.frog &&
          !resident.room
        )
          drawFishingLine(
            ctx,
            at,
            unit,
            resident,
            resident.fishingTarget,
            resident.fishingElapsed,
            "waiting",
            resident.surfing,
            personHeight(resident.id),
            fishingTip(
              { ...resident, character: resident.id },
              resident.fishingElapsed,
            ),
          );
      }
    if (state.action === "fish" && !state.salute)
      drawFishingLine(
        ctx,
        at,
        unit,
        state.position,
        state.fishingTarget,
        state.fishingElapsed,
        state.fishingPhase,
        state.surfing,
        personHeight(state.character),
        fishingTip(state, state.fishingElapsed),
      );
    if (state.heart) {
      const p = at(state.heart.x, state.heart.z),
        age = Math.max(0, time - state.heart.born);
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - age / 1400);
      ctx.fillStyle = "#f7a1b2";
      for (let i = 0; i < 3; i++) {
        ctx.font = `${Math.round(unit * (0.28 + i * 0.04))}px sans-serif`;
        ctx.fillText(
          "♥",
          p.x + (i - 1) * unit * 0.38,
          p.y - unit * (2.5 + age / 1100 + i * 0.2),
        );
      }
      ctx.restore();
    }
    if (flight > time) {
      const duration = flightMode === "out" ? flyDepartureMs : flyArrivalMs;
      const elapsed = time - (flight - duration),
        f = flightFrame(flightMode, elapsed);
      const p = at(state.position.x, state.position.z),
        h = personHeight(state.character),
        appearance = flightAppearance(state.character, state.outfit);
      if (f.player) {
        const action =
          f.phase === "turn" || f.phase === "pickup"
            ? "call"
            : f.phase === "release"
              ? state.surfing
                ? "surf"
                : "land"
              : null;
        const id = appearance.layered
          ? appearance.body
          : action && artwork[state.character + "-" + action]
            ? state.character + "-" + action
            : costume;
        const local =
          f.phase === "release"
            ? Math.max(0, elapsed - flyArrivalMs * 0.62)
            : elapsed;
        const frameTime =
          action === "land"
            ? Math.min(
                (artwork[id]?.frameMs || 100) * (artwork[id]?.columns || 4) - 1,
                local,
              )
            : local;
        sprite(
          id,
          state.position.x,
          state.position.z,
          h,
          f.direction,
          !!action,
          frameTime,
        );
      }
      const releasingOnDuck =
        !appearance.layered &&
        !state.surfing &&
        f.phase === "release" &&
        elapsed - flyArrivalMs * 0.62 <
          ((artwork[state.character + "-land"]?.columns || 4) / 2) *
            (artwork[state.character + "-land"]?.frameMs || 100);
      if (f.bird && !releasingOnDuck) {
        const bx = p.x + f.x * width * 0.55,
          by = p.y + f.y * height * 0.75;
        const rider = appearance.rider;
        const layered = !f.player && appearance.layered;
        const id = !f.player && !layered ? rider : "duck-flight",
          sheet = artwork[id],
          img = image(id);
        ctx.fillStyle = `rgba(23,36,41,${0.22 * f.shadow})`;
        ctx.beginPath();
        ctx.ellipse(
          p.x,
          p.y,
          unit * 0.7 * f.shadow,
          unit * 0.2 * f.shadow,
          0,
          0,
          Math.PI * 2,
        );
        ctx.fill();
        if (img && sheet) {
          ctx.save();
          ctx.translate(bx, by - unit * 0.5);
          ctx.rotate(f.angle);
          if (layered) {
            const standby = actorArt.resolve(appearance.body, image);
            const body = standby?.sheet,
              bodyImage = standby?.image;
            if (bodyImage && body) {
              ctx.save();
              ctx.imageSmoothingEnabled = !!body.smooth;
              // The duck's foreground covers the lower legs, keeping a seated silhouette.
              ctx.beginPath();
              ctx.rect(-unit * 2, -unit * 4, unit * 4, unit * 3.05);
              ctx.clip();
              drawSprite(
                ctx,
                bodyImage,
                body,
                -unit * 0.12,
                -unit * 0.75,
                (unit * h * 0.76 * body.ch) / body.bodyHeight,
                2,
                false,
                0,
                undefined,
                pixelRatio,
                customLookForAsset(standby.id, renderedLooks),
              );
              ctx.restore();
            }
          }
          drawSprite(
            ctx,
            img,
            sheet,
            0,
            0,
            (unit * (!f.player && !layered ? h * 0.94 : 1.35) * sheet.ch) /
              (sheet.bodyHeight || sheet.ch),
            2,
            true,
            elapsed,
            undefined,
            pixelRatio,
            customLookForAsset(id, renderedLooks),
          );
          ctx.restore();
        } else if (layered) {
          // Don't leave a hole between pickup and release on a slow connection.
          sprite(
            appearance.body,
            state.position.x,
            state.position.z,
            h,
            2,
            false,
            0,
          );
        }
      }
      if (f.fade) {
        ctx.fillStyle = `rgba(9,16,24,${f.fade})`;
        ctx.fillRect(0, 0, width, height);
      }
      canvas.dataset.flightPhase = f.phase;
      canvas.dataset.flightCostume = appearance.body;
      canvas.dataset.flightMount = "duck";
    } else canvas.dataset.flightPhase = "idle";
    if (holdingFade) {
      ctx.fillStyle = "#091018";
      ctx.fillRect(0, 0, width, height);
    }
    canvas.dataset.residentActivities = JSON.stringify(
      (state.residents || [])
        .filter((r) => r.id !== state.character)
        .map((r) => ({ id: r.id, activity: r.activity, bike: r.bike })),
    );
    canvas.dataset.surfingResidents = JSON.stringify(
      (state.residents || [])
        .filter((r) => r.id !== state.character && r.surfing)
        .map((r) => r.id),
    );
    canvas.dataset.duckActivity =
      state.duckPlay && !state.duckPlay.done ? state.duckPlay.kind : "idle";
    canvas.dataset.ducks = JSON.stringify(
      (state.animals || [])
        .filter((a) => a.kind === "duck")
        .map((a) => ({
          id: a.id,
          x: a.x,
          z: a.z,
          inWater: a.inWater,
        })),
    );
    canvas.dataset.playgroundStage = state.playground?.player.stage || "idle";
    canvas.dataset.noFacePhase = state.noFace
      ? state.noFace.returning
        ? "returning"
        : state.noFace.age < 900
          ? "emerging"
          : state.noFace.age < 3200
            ? "offering"
            : "bowing"
      : "peeking";
    canvas.dataset.dogActivity =
      state.dogPlay && !state.dogPlay.done ? state.dogPlay.kind : "idle";
    canvas.dataset.bikeRide = state.bikeRide?.phase || "idle";
    canvas.dataset.waterRide =
      state.waterRide && !state.waterRide.done ? state.waterRide.id : "idle";
    canvas.dataset.skateRide =
      state.skateRide && !state.skateRide.done ? state.skateRide.phase : "idle";
    canvas.dataset.oceanPraise = state.oceanPraise?.speaking
      ? "speaking"
      : "idle";
    canvas.dataset.waterTrick = state.waterRide?.trick || "idle";
    canvas.dataset.move = move ? state.abilityEffect.move : "idle";
    canvas.dataset.glidePhase = glide?.phase || "idle";
    canvas.dataset.npcTricks = JSON.stringify(state.npcTricks || []);
    canvas.dataset.night = (state.night || 0).toFixed(2);
    canvas.dataset.abilityEffect = abilityActive(
      state.abilityEffect,
      state.worldTime,
    )
      ? state.abilityEffect.kind
      : "idle";
    canvas.dataset.visitingResidents = JSON.stringify(
      (state.residents || [])
        .filter((r) => r.room)
        .map((r) => ({
          id: r.id,
          room: r.room,
        })),
    );
    canvas.dataset.webEffects = String(state.webEffects?.length || 0);
    canvas.dataset.renderer = "pixel-art";
    canvas.dataset.zoom = zoom.toFixed(2);
    canvas.dataset.character = state.character;
    canvas.dataset.pose = costume;
    canvas.dataset.outfit = state.outfit || "everyday";
    canvas.dataset.fishingPhase = state.fishingPhase || "idle";
    canvas.dataset.surfing = String(!!state.surfing);
    canvas.dataset.direction = String(state.direction);
    canvas.dataset.moving = String(state.moving);
    canvas.dataset.salute = state.salute ? String(state.salute.frame) : "idle";
    canvas.dataset.skyTime = String(Math.floor(state.skyTime || 0));
    canvas.dataset.room = state.room || "town";
    canvas.dataset.inputTrace = JSON.stringify(state.inputTrace);
    canvas.dataset.playerX = state.position.x.toFixed(2);
    canvas.dataset.playerZ = state.position.z.toFixed(2);
    art.endFrame();
  }
  async function loadTown() {
    // Longer character atlases are decoded only when their action/costume is
    // visible. Phones need the town and family first, not every possible pose.
    const initialPeople = new Set(characters.map((person) => person.id));
    await Promise.all(
      Object.keys(artwork)
        .filter(
          (id) =>
            !id.startsWith("interior-") &&
            (!artwork[id].src?.startsWith("/world/games/") ||
              ["trainer-stool", "seahorse-rocker"].includes(id)) &&
            !bugArt.has(id) &&
            !id.startsWith("fish-") &&
            (!artwork[id].detailVersion || initialPeople.has(id)),
        )
        .map((id) => art.load(id)),
    );
    invalidate();
  }
  return {
    canvas,
    draw,
    loadTown,
    poseReady: (id) => !!image(id),
    poseFailed: (id) => (failures.get(id)?.delay || 0) >= 4000,
    labels: () => labels,
    resize() {
      width = host.clientWidth || window.innerWidth;
      height = host.clientHeight || window.innerHeight;
      // CSS dimensions still drive camera/input math. Only the backing bitmap
      // grows for Retina screens; cap it at 2x / eight megapixels so phone GPU
      // memory stays bounded. A 1x canvas looked soft on high-density displays.
      const requestedRatio = Math.max(1, window.devicePixelRatio || 1);
      pixelRatio = Math.max(
        1,
        Math.min(
          requestedRatio,
          2,
          Math.sqrt((8 * 1024 * 1024) / (width * height)),
        ),
      );
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      canvas.dataset.pixelRatio = pixelRatio.toFixed(2);
    },
    loadRoom: async (id) => {
      await art.load("interior-" + id);
    },
    hit(x, y) {
      const r = canvas.getBoundingClientRect();
      return {
        x: (x - r.left - width / 2) / unit + focus.x,
        z: (y - r.top - height * viewY) / unit + focus.z,
      };
    },
    movement: (dx, dz) => ({
      dx,
      dz,
    }),
    facing: (x, z) => ({
      x,
      z,
    }),
    speedScale: () => 1,
    animating: () => true,
    snapCamera(p) {
      focus = {
        ...p,
      };
    },
    setZoom(delta) {
      zoom = Math.max(0.25, Math.min(3, zoom + delta));
      if (room) roomZoom = zoom;
      else townZoom = zoom;
      invalidate();
    },
    holdFade(value) {
      holdingFade = value;
      invalidate();
    },
    cancelFly() {
      holdingFade = false;
      flight = 0;
      invalidate();
    },
    fly(mode = "in") {
      flightMode = mode;
      flight =
        performance.now() + (mode === "out" ? flyDepartureMs : flyArrivalMs);
      invalidate();
    },
    dispose() {
      disposed = true;
      pixels.clear();
      requested.clear();
      failures.clear();
      actorArt.clear();
      terrain.dispose();
      art.clear();
      canvas.remove();
    },
  };
}
