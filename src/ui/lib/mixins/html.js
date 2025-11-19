class Html {
  constructor(type, classes = [], attributes = {}, innerText) {
    this.el = document.createElement(type);

    // apply classes (array) as multiple arguments
    this.el.classList.add(...classes);

    // set attributes
    for (let attribute in attributes) {
      this.el.setAttribute(attribute, attributes[attribute]);
    }

    // set innerText
    if (innerText) {
      this.el.innerText = innerText;
    }

    return this.el;
  }
}

export default function html(type, classes, attributes, innerText) {
  return new Html(type, classes, attributes, innerText);
}
