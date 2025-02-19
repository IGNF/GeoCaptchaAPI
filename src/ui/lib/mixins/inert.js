/**
 * Pseudo polyfill for inert attribute
 */

function getFocusableElements(parent) {
  return parent.querySelectorAll(
    'a[href], button, input, textarea, select, details, [tabindex]',
  );
}

function addOrRemoveTabindex(inertElements, addTabindex) {
  inertElements.forEach((inertElement) => {
    let focusableElements = getFocusableElements(inertElement);
    focusableElements.forEach((element) => {
      if (addTabindex) {
        element.setAttribute('tabindex', -1);
      }
      else {
        element.removeAttribute('tabindex');
      }
    });
  });
}

export default {
  set(...inertElements) {
    addOrRemoveTabindex(inertElements, true);
  },
  unset(...inertElements) {
    addOrRemoveTabindex(inertElements, false);
  },
};
