// Everything the eye sees, drawn on one canvas. The palette stays low-contrast
// and readable as it darkens: the sky deepens, the stars thin out, the settled
// rings turn a soft green, and a veil of night settles over the whole scene one
// ring at a time. The renderer never owns game state; it paints the puzzle it is
// given, at the moment (`time`, in seconds) it is given, so a screenshot can ask
// for a fixed moment and get the same frame every time.

import { BREATH, FIELD, FONT, PALETTE } from './config.js';
import { breathPhase, dimLevel, isBreathing, angleGap } from './puzzle.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_BREATH = 'breath';
export const SCREEN_END = 'end';

const TAU = Math.PI * 2;

function mix(hexA, hexB, t) {
  const a = [1, 3, 5].map((i) => parseInt(hexA.slice(i, i + 2), 16));
  const b = [1, 3, 5].map((i) => parseInt(hexB.slice(i, i + 2), 16));
  const mixed = a.map((v, i) => Math.round(v + (b[i] - v) * t));
  return `rgb(${mixed[0]}, ${mixed[1]}, ${mixed[2]})`;
}

function withAlpha(hex, alpha) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    const width = Math.round(FIELD.width * scale);
    const height = Math.round(FIELD.height * scale);
    canvas.width = width;
    canvas.height = height;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  }

  function drawSky(puzzle, time) {
    const dim = dimLevel(puzzle);
    const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, mix(PALETTE.skyTop, PALETTE.skyTopDim, dim));
    gradient.addColorStop(1, mix(PALETTE.skyBottom, PALETTE.skyBottomDim, dim));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const star of puzzle.skyStars) {
      const twinkle = 0.45 + 0.55 * Math.sin(time * star.speed + star.twinkle);
      ctx.globalAlpha = (0.25 + 0.6 * twinkle) * (1 - dim * 0.55);
      ctx.fillStyle = '#dfe4f5';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.size, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawMoon(puzzle, time) {
    const dim = dimLevel(puzzle);
    const { centreX, centreY } = FIELD;
    const glow = ctx.createRadialGradient(centreX, centreY, 10, centreX, centreY, 120);
    glow.addColorStop(0, withAlpha(PALETTE.moonGlow, 0.30 * (1 - dim * 0.5)));
    glow.addColorStop(1, withAlpha(PALETTE.moonGlow, 0));
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(centreX, centreY, 120, 0, TAU);
    ctx.fill();
    ctx.fillStyle = mix(PALETTE.moon, '#8d8468', dim * 0.55);
    ctx.beginPath();
    ctx.arc(centreX, centreY, 46, 0, TAU);
    ctx.fill();
    // Closed eyes and a small resting mouth: the moon is asleep, and stays asleep.
    ctx.strokeStyle = withAlpha('#4a4232', 0.85);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    for (const dx of [-16, 16]) {
      ctx.beginPath();
      ctx.arc(centreX + dx, centreY - 6, 8, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(centreX, centreY + 14, 7, Math.PI * 0.2, Math.PI * 0.8);
    ctx.stroke();
    // A slow breath of light around the sleeper.
    const breathe = 0.5 + 0.5 * Math.sin(time * 0.5);
    ctx.strokeStyle = withAlpha(PALETTE.moonGlow, 0.10 + 0.08 * breathe);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(centreX, centreY, 58 + breathe * 4, 0, TAU);
    ctx.stroke();
  }

  function drawRings(puzzle, time) {
    const { centreX, centreY } = FIELD;
    const dim = dimLevel(puzzle);
    puzzle.rings.forEach((ring, index) => {
      const selected = index === puzzle.selected && !ring.settled && !isBreathing(puzzle);
      // The pale marks: where this ring's stars belong. A mark glows when its own
      // star drifts close, so the player can feel the way home.
      for (let i = 0; i < ring.marks.length; i += 1) {
        const starGap = Math.abs(angleGap(ring.angle + ring.offsets[i], ring.marks[i]));
        const close = starGap < 0.45;
        const mx = centreX + Math.cos(ring.marks[i]) * ring.radius;
        const my = centreY + Math.sin(ring.marks[i]) * ring.radius;
        ctx.globalAlpha = close ? 0.95 : 0.5;
        ctx.fillStyle = close ? PALETTE.markNear : PALETTE.mark;
        ctx.beginPath();
        ctx.arc(mx, my, close ? 6 : 4.5, 0, TAU);
        ctx.fill();
        ctx.globalAlpha = close ? 0.5 : 0.22;
        ctx.strokeStyle = close ? PALETTE.markNear : PALETTE.mark;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(mx, my, 11, 0, TAU);
        ctx.stroke();
      }
      // The ring itself.
      ctx.globalAlpha = 1;
      ctx.strokeStyle = ring.settled ? PALETTE.ringSettled : selected ? PALETTE.ringSelected : PALETTE.ring;
      ctx.lineWidth = ring.settled ? 3.5 : selected ? 4 : ring.width;
      ctx.globalAlpha = ring.settled ? 0.95 : selected ? 1 : 0.75 * (1 - dim * 0.3);
      ctx.beginPath();
      ctx.arc(centreX, centreY, ring.radius, 0, TAU);
      ctx.stroke();
      if (selected) {
        ctx.globalAlpha = 0.35 + 0.15 * Math.sin(time * 2);
        ctx.strokeStyle = PALETTE.ringSelected;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(centreX, centreY, ring.radius + 10, 0, TAU);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      // The ring's stars, riding its angle.
      for (let i = 0; i < ring.offsets.length; i += 1) {
        const a = ring.angle + ring.offsets[i];
        const x = centreX + Math.cos(a) * ring.radius;
        const y = centreY + Math.sin(a) * ring.radius;
        const glow = ring.settled ? 0.9 : 0.65 + 0.25 * Math.sin(time * 1.4 + i);
        ctx.globalAlpha = glow * (1 - dim * 0.25);
        ctx.fillStyle = PALETTE.star;
        ctx.beginPath();
        ctx.arc(x, y, ring.settled ? 7 : 6, 0, TAU);
        ctx.fill();
        ctx.globalAlpha = glow * 0.35;
        ctx.beginPath();
        ctx.arc(x, y, 12, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    });
  }

  function drawFireflies(puzzle, time) {
    const dim = dimLevel(puzzle);
    for (const fly of puzzle.fireflies) {
      let x = fly.x + Math.sin(time * 0.25 + fly.phase) * fly.drift * 2;
      let y = fly.y + Math.cos(time * 0.2 + fly.phase) * fly.drift;
      if (fly.home >= 0) {
        // A settled ring's firefly has drifted home to the sleeping moon.
        x = fly.x + (FIELD.centreX - fly.x) * 0.6;
        y = fly.y + (FIELD.centreY - fly.y) * 0.6;
      }
      const glow = 0.35 + 0.4 * Math.sin(time * 0.9 + fly.phase * 3);
      ctx.globalAlpha = Math.max(0.08, glow) * (1 - dim * 0.45);
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath();
      ctx.arc(x, y, fly.size, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawVeil(puzzle) {
    const dim = dimLevel(puzzle);
    if (dim <= 0) return;
    ctx.fillStyle = withAlpha(PALETTE.veil, dim * 0.55);
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function text(message, x, y, size, colour, weight = 400) {
    ctx.fillStyle = colour;
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(message, x, y);
  }

  function drawTitle(puzzle) {
    text('Lullock', FIELD.centreX, 128, 64, PALETTE.text, 300);
    text('the bedtime puzzle that dims you to sleep', FIELD.centreX, 178, 20, PALETTE.muted);
    text('Turn each ring until its stars rest on the pale marks.', FIELD.centreX, 596, 19, PALETTE.text);
    text('One ring settles, the room dims a little, the hum quiets.', FIELD.centreX, 624, 19, PALETTE.muted);
    text('← → or drag to turn · 1 2 3 to choose a ring · no score, no timer, no hurry', FIELD.centreX, 652, 17, PALETTE.muted);
    text('press Space or click to begin', FIELD.centreX, 690, 18, PALETTE.ringSelected);
  }

  function drawPlayHud(puzzle) {
    const settled = puzzle.settledCount;
    const total = puzzle.rings.length;
    const ringNames = ['near', 'middle', 'far'];
    const current = puzzle.rings[puzzle.selected];
    text(
      current && !current.settled
        ? `ring ${puzzle.selected + 1} of ${total} — the ${ringNames[puzzle.selected]} ring · turn with ← → or drag`
        : `${settled} of ${total} rings settled — breathe easy`,
      FIELD.centreX, 690, 17, PALETTE.muted,
    );
    // Three small moons along the top: one lit per settled ring.
    for (let i = 0; i < total; i += 1) {
      const x = FIELD.centreX - (total - 1) * 16 + i * 32;
      ctx.globalAlpha = i < settled ? 1 : 0.35;
      ctx.fillStyle = i < settled ? PALETTE.ringSettled : PALETTE.muted;
      ctx.beginPath();
      ctx.arc(x, 26, 7, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawBreath(puzzle) {
    const phase = breathPhase(puzzle);
    let radius;
    let word;
    if (phase.kind === 'in') {
      radius = 70 + phase.t * 90;
      word = 'breathe in';
    } else if (phase.kind === 'hold') {
      radius = 160;
      word = 'hold, soft and still';
    } else {
      radius = 160 - phase.t * 90;
      word = 'breathe out';
    }
    const glow = ctx.createRadialGradient(FIELD.centreX, FIELD.centreY, 10, FIELD.centreX, FIELD.centreY, radius + 60);
    glow.addColorStop(0, withAlpha(PALETTE.breath, 0.20));
    glow.addColorStop(1, withAlpha(PALETTE.breath, 0));
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(FIELD.centreX, FIELD.centreY, radius + 60, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = withAlpha(PALETTE.breath, 0.85);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(FIELD.centreX, FIELD.centreY, radius, 0, TAU);
    ctx.stroke();
    text(word, FIELD.centreX, FIELD.centreY, 30, PALETTE.text, 300);
    text(`breath ${phase.breath} of ${BREATH.count}`, FIELD.centreX, FIELD.centreY + 46, 17, PALETTE.muted);
    text('the puzzle is done — only breathing is left', FIELD.centreX, 690, 17, PALETTE.muted);
  }

  function drawEnd() {
    text('sleep well', FIELD.centreX, 150, 48, PALETTE.text, 300);
    text('the rings are settled, the room is dark, the night is yours', FIELD.centreX, 200, 19, PALETTE.muted);
    text('press R to drift again', FIELD.centreX, 690, 18, PALETTE.ringSelected);
  }

  function draw(puzzle, screen, time) {
    fit();
    drawSky(puzzle, time);
    drawFireflies(puzzle, time);
    if (screen === SCREEN_END) {
      // The rings are gone; only the sleeping moon is left.
      drawMoon(puzzle, time);
    } else if (screen !== SCREEN_BREATH) {
      drawMoon(puzzle, time);
      drawRings(puzzle, time);
    }
    drawVeil(puzzle);
    if (screen === SCREEN_TITLE) drawTitle(puzzle);
    else if (screen === SCREEN_PLAY) drawPlayHud(puzzle);
    else if (screen === SCREEN_BREATH) drawBreath(puzzle);
    else if (screen === SCREEN_END) drawEnd();
  }

  return { draw, fit };
}
