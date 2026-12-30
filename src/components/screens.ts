import { useMedia } from './useMedia';

// The two questions a layout asks about the screen in the visitor's hand. The computer's layout is not touched by either.

/** A phone held upright: one column, tall pictures, the menu folded away. The same width as in the styles. */
const PHONE = '(max-width: 700px)';
/** A finger and no pointer, a phone or a tablet: nothing can be hovered, so what a hover shows there shows by itself here. */
const TOUCH = '(hover: none)';

export const usePhone = () => useMedia(PHONE);
export const useTouch = () => useMedia(TOUCH);
