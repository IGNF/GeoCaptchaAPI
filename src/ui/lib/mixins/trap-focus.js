/**
 * Trap focus inside modal
 * Deal with first/last focusable elements
 */

let firstFocusableElement = null;
let lastFocusableElement = null;

export default {
  setFirstFocusableElement(element) {
    firstFocusableElement = element;
    // if tab+shift key, set focus to lastFocusableElement
    firstFocusableElement.onkeydown = (evt) => {
      if (evt.keyCode === 9 && evt.shiftKey && lastFocusableElement) {
        evt.preventDefault();
        lastFocusableElement.focus();
      }
    };
  },
  setLastFocusableElement(element) {
    lastFocusableElement = element;
    lastFocusableElement.onkeydown = (evt) => {
      if (evt.keyCode === 9 && !evt.shiftKey && firstFocusableElement) {
        evt.preventDefault();
        firstFocusableElement.focus();
      }
    };
  },
  getFirstFocusableElement() {
    return firstFocusableElement;
  },
  getLastFocusableElement() {
    return lastFocusableElement;
  },
};
