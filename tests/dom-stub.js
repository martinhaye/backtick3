/** Minimal DOM stubs so Preact can render under Node (zero-dep smoke tests). */

export function installDomStub() {
  const noop = () => {};
  const makeEl = (tag = "div") => ({
    nodeName: tag,
    nodeType: 1,
    tagName: String(tag).toUpperCase(),
    style: {},
    attributes: {},
    childNodes: [],
    children: [],
    parentNode: null,
    textContent: "",
    appendChild(child) {
      child.parentNode = this;
      this.childNodes.push(child);
      this.children.push(child);
      return child;
    },
    insertBefore(child, ref) {
      child.parentNode = this;
      const i = this.childNodes.indexOf(ref);
      if (i < 0) this.childNodes.push(child);
      else this.childNodes.splice(i, 0, child);
      return child;
    },
    removeChild(child) {
      const i = this.childNodes.indexOf(child);
      if (i >= 0) this.childNodes.splice(i, 1);
      child.parentNode = null;
      return child;
    },
    setAttribute(name, value) {
      this.attributes[name] = value;
    },
    getAttribute(name) {
      return this.attributes[name] ?? null;
    },
    addEventListener: noop,
    removeEventListener: noop,
  });

  const doc = {
    createElementNS(_ns, tag) {
      return makeEl(tag);
    },
    createElement(tag) {
      return makeEl(tag);
    },
    createTextNode(text) {
      return { nodeType: 3, nodeName: "#text", textContent: text, nodeValue: text, parentNode: null };
    },
    getElementById() {
      return makeEl("div");
    },
  };

  globalThis.document = doc;
  globalThis.window = globalThis;
  globalThis.Node = { ELEMENT_NODE: 1, TEXT_NODE: 3, DOCUMENT_NODE: 9 };
  globalThis.Event = class Event {};
}
