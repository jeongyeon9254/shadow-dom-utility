export const Fragment: unique symbol = Symbol.for('domx.fragment');

type Props = Record<string, unknown> & { children?: unknown };

function isEventProp(propName: string): boolean {
  // Support: onClick / onclick / on:click / (click)
  if (propName.startsWith('on:')) return true;
  if (propName.startsWith('(') && propName.endsWith(')')) return true;
  if (propName.toLowerCase().startsWith('on')) return true;
  return false;
}

function toEventName(propName: string): string {
  if (propName.startsWith('on:')) return propName.slice(3);
  if (propName.startsWith('(') && propName.endsWith(')')) return propName.slice(1, -1);
  return propName.replace(/^on/i, '').toLowerCase();
}

function appendChild(target: Node, child: unknown): void {
  if (child === null || child === undefined || child === false) return;

  if (Array.isArray(child)) {
    for (const c of child) appendChild(target, c);
    return;
  }

  if (child instanceof Node) {
    target.appendChild(child);
    return;
  }

  const text = document.createTextNode(String(child));
  target.appendChild(text);
}

function camelToKebab(input: string): string {
  return input.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
}

function setProperty<E extends Element>(el: E, key: string, value: unknown): void {
  if (key === 'children' || value === undefined) return;

  if (key === 'ref' && typeof value === 'function') {
    (value as (el: E) => void)(el);
    return;
  }

  if (key === 'className' || key === 'class') {
    if (typeof value === 'string') el.setAttribute('class', value);
    return;
  }

  if (key === 'style' && value && typeof value === 'object') {
    const styleObj = value as Record<string, unknown>;
    for (const [name, val] of Object.entries(styleObj)) {
      if (val === undefined || val === null || val === false) continue;
      const cssName = camelToKebab(name);
      (el as unknown as HTMLElement).style.setProperty(cssName, String(val));
    }
    return;
  }

  // Inject CSS text into shadowRoot as <style> when styleSrc provided
  if (key === 'styleSrc' && typeof value === 'string') {
    const root = (el.getRootNode && (el.getRootNode() as ShadowRoot)) || null;
    if (root && (root as any).host) {
      const s = document.createElement('style');
      s.textContent = value as string;
      root.appendChild(s);
    }
    return;
  }

  if (isEventProp(key) && typeof value === 'function') {
    el.addEventListener(toEventName(key), value as EventListener);
    return;
  }

  if (typeof value === 'boolean') {
    if (value) el.setAttribute(key, '');
    else el.removeAttribute(key);
    return;
  }

  if (key in el) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (el as any)[key] = value as unknown;
    } catch {
      if (value == null) el.removeAttribute(key);
      else el.setAttribute(key, String(value));
    }
  } else if (value == null) {
    el.removeAttribute(key);
  } else {
    el.setAttribute(key, String(value));
  }
}

function createElement(type: unknown, props: Props | null): Node {
  if (type === Fragment) {
    const frag = document.createDocumentFragment();
    if (props && 'children' in props) appendChild(frag, (props as Props).children);
    return frag;
  }

  if (typeof type === 'function') {
    // Function component
    return (type as (p: Props) => Node)(props ?? {});
  }

  if (typeof type === 'string') {
    const el =
      type === 'svg'
        ? document.createElementNS('http://www.w3.org/2000/svg', 'svg')
        : document.createElement(type);

    if (props) {
      for (const [k, v] of Object.entries(props)) setProperty(el, k, v);
    }

    const children = props?.children;
    if (children !== undefined) appendChild(el, children);
    return el;
  }

  throw new Error('Unsupported JSX element type');
}

export function jsx(type: unknown, props: Props, _key?: unknown): Node {
  return createElement(type, props ?? null);
}

export function jsxs(type: unknown, props: Props, _key?: unknown): Node {
  return createElement(type, props ?? null);
}

// Some toolchains call jsxDEV in dev mode. Provide alias for compatibility.
export function jsxDEV(type: unknown, props: Props): Node {
  return createElement(type, props ?? null);
}
