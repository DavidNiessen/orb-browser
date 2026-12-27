// Orb: movements of the window.
//
// Every movement changes only `transform` and `opacity`, which the graphics
// process runs by itself. A new movement starts from wherever the current one
// is, so nobody has to wait for an animation.

export const GLIDE = 'cubic-bezier(.2,.8,.2,1)';
export const SPRING = 'cubic-bezier(.22,1.2,.36,1)';

const still = matchMedia('(prefers-reduced-motion: reduce)');

// 1 is the normal speed, 2 is twice as slow. 0 switches movements off.
let slowness = 1;
export function setSlowness(value: number) {
  slowness = value;
}

export function duration(ms: number): number {
  return still.matches ? 0 : ms * slowness;
}

const running = new WeakMap<Element, Animation>();

// The horizontal position an element has on screen at this moment, relative to
// where the layout puts it.
export function shiftOf(el: Element): number {
  const t = getComputedStyle(el).transform;
  return t === 'none' ? 0 : new DOMMatrixReadOnly(t).m41;
}

// Moves elements sideways, all in the same frame. Resolves with false if a
// newer movement took over.
export async function slide(
    moves: Array<{el: HTMLElement, from: number, to: number}>, ms: number,
    easing: string = GLIDE): Promise<boolean> {
  const start = document.timeline.currentTime;
  const time = duration(ms);
  const animations = moves.map(({el, from, to}) => {
    const a = el.animate(
        [
          {transform: `translateX(${from}px)`},
          {transform: `translateX(${to}px)`},
        ],
        {duration: time, easing, fill: 'both'});
    // The old one is removed only after the new one is in place.
    running.get(el)?.cancel();
    running.set(el, a);
    return a;
  });
  if (time > 0 && start !== null) {
    // Without this, each would start when it is ready, and they could be apart
    // by a frame.
    await Promise.all(animations.map(a => a.ready)).catch(() => {});
  }
  const done = await Promise.all(animations.map(
      a => a.finished.then(() => true, () => false)));
  return done.every(d => d) &&
      moves.every(({el}, i) => running.get(el) === animations[i]);
}

// Removes the movement, so that the layout alone decides again.
export function settle(...els: HTMLElement[]) {
  for (const el of els) {
    running.get(el)?.cancel();
    running.delete(el);
  }
}

// Lets elements glide from their old to their new place after a layout change.
export function glideFrom(
    old: Map<string, DOMRect>, els: Map<string, HTMLElement>, ms: number) {
  if (duration(ms) === 0) {
    return;
  }
  // The old place is where it was on screen, even in the middle of a move.
  for (const el of els.values()) {
    for (const x of el.getAnimations()) {
      if (x.id === 'glide') {
        x.cancel();
      }
    }
  }
  // First read all places, then start all moves. Taking turns would lay out
  // the list again for every element.
  const now = new Map(
      [...els].map(([id, el]) => [id, el.getBoundingClientRect()]));
  for (const [id, el] of els) {
    const a = old.get(id);
    if (!a) {
      el.animate([{opacity: 0}, {opacity: 1}], {
        duration: duration(ms),
        easing: GLIDE,
      });
      continue;
    }
    const b = now.get(id)!;
    const dx = a.left - b.left;
    const dy = a.top - b.top;
    if (dx || dy) {
      const x = el.animate(
          [{transform: `translate(${dx}px,${dy}px)`}, {transform: 'none'}],
          {duration: duration(ms), easing: GLIDE});
      x.id = 'glide';
    }
  }
}
