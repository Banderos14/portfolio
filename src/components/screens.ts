import { useMedia } from './useMedia';

// The two questions a layout asks about the screen in the visitor's hand. The computer's layout is not touched by either.

/** A phone held upright: one column, tall pictures, the menu folded away. The same width as in the styles. */
const PHONE = '(max-width: 700px)';
/** A finger and no pointer, a phone or a tablet: nothing can be hovered, so what a hover shows there shows by itself here. */
const TOUCH = '(hover: none)';

/** A tablet: a finger again, with room for the computer's layout. (A phone lying on its side is wide too, but low.) */
const PAD = '(hover: none) and (min-width: 701px) and (min-height: 600px)';

export const usePhone = () => useMedia(PHONE);
export const useTouch = () => useMedia(TOUCH);

/** What the visitor holds. Their sites are shown on the very same thing: an iPhone or an iPad drawn in the page (DeviceShell). */
export type Held = 'phone' | 'pad';
export function useHeld(): Held | null {
  const phone = useMedia(`${TOUCH} and ${PHONE}`);
  const pad = useMedia(PAD);
  return phone ? 'phone' : pad ? 'pad' : null;
}
/** An upright tablet: the scattered desk of the phone fits it better than the wide one. */
export const useUprightPad = () => useMedia(`${PAD} and (orientation: portrait)`);
/** The same question asked once, outside a component. */
export const isHeld = () => window.matchMedia(`${PHONE}, ${PAD}`).matches;
