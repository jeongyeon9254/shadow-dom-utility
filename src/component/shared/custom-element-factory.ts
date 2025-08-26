export type AttributeRecord = Record<string, string | null>;

export interface HostMetadata {
  id?: string;
  class?: string;
  code?: string; // maps to data-code
  value?: string; // maps to data-value
  initial?: boolean; // maps to data-initial
}

export type StyleInput = string | CSSStyleSheet;

export interface RendererContext {
  host: HTMLElement;
  shadowRoot: ShadowRoot | null;
  setStyles: (input: StyleInput | StyleInput[]) => void;
  updateHostMeta: (meta: HostMetadata) => void;
  setHostAttr: (name: string, value: string | null) => void;
  onMount: (cb: () => void) => void;
  onUnmount: (cb: () => void) => void;
  useState: <T>(key: string, init: () => T) => [T, (next: T | ((prev: T) => T)) => void];
  invalidate: () => void;
  setRenderMode: (mode: 'shadow' | 'light' | 'none') => void;
}

export interface DefineElementOptions<Props> {
  observedAttributes?: string[];
  mapAttributesToProps?: (attributes: AttributeRecord) => Props;
  shadowRootInit?: ShadowRootInit;
}

export class CustomElementFactory {
  static define<Props>(
    tagName: `${string}-${string}`,
    render: (props: Props, ctx: RendererContext) => Node | null,
    options: DefineElementOptions<Props> = {}
  ): void {
    const { observedAttributes, mapAttributesToProps, shadowRootInit } = options;

    class GeneratedElement extends HTMLElement {
      static _renderer = render;
      private _shadow: ShadowRoot | null = null;
      private _props!: Props;
      public _adoptedSheets: CSSStyleSheet[] = [];
      private _styleEls: HTMLStyleElement[] = [];
      private _styleTextSet: Set<string> = new Set();
      private _mountCallbacks: Array<() => void> = [];
      private _unmountCallbacks: Array<() => void> = [];
      private _didCallMountCbs = false;
      private _state = new Map<string, unknown>();
      private _invalidateScheduled = false;
      private _renderMode: 'shadow' | 'light' | 'none' = 'shadow';

      private _ensureShadow(): ShadowRoot {
        if (!this._shadow) {
          this._shadow = this.attachShadow(shadowRootInit ?? { mode: 'open' });
        }
        return this._shadow;
      }

      static get observedAttributes(): string[] {
        const base = observedAttributes ?? [];
        const meta = ['data-code', 'data-value', 'data-initial', 'class', 'id'];
        if (base.length === 0) return meta;
        const set = new Set<string>([...base, ...meta]);
        return Array.from(set);
      }

      constructor() {
        super();
        // initialize props once with defaults merged
        const attrProps = mapAttributesToProps
          ? mapAttributesToProps(this._collectAttributes())
          : ({} as Props);
        const defaultMeta: any = {
          id: this.id || undefined,
          class: this.className || undefined,
          dataCode: this.getAttribute('data-code') ?? undefined,
          dataValue: this.getAttribute('data-value') ?? undefined,
          dataInitial: this.getAttribute('data-initial') === 'true',
        };
        this._props = { ...defaultMeta, ...(attrProps as any) } as unknown as Props;
      }

      connectedCallback(): void {
        const node = render(this._props as Props, {
          host: this,
          shadowRoot: this._shadow,
          // expose style controls to renderer via ctx
          setStyles: (input: StyleInput | StyleInput[]) => this._setStyles(input),
          updateHostMeta: (meta: HostMetadata) => this.setHostMeta(meta),
          setHostAttr: (name: string, value: string | null) => this._setOrRemove(name, value),
          onMount: (cb: () => void) => {
            if (!this._didCallMountCbs) this._mountCallbacks.push(cb);
          },
          onUnmount: (cb: () => void) => {
            if (!this._didCallMountCbs) this._unmountCallbacks.push(cb);
          },

          useState: <T>(key: string, init: () => T) => {
            const value = this._state.has(key) ? (this._state.get(key) as T) : (init() as T);
            if (!this._state.has(key)) this._state.set(key, value);
            const setter = (next: T | ((prev: T) => T)) => {
              const prev = this._state.get(key) as T;
              const v = typeof next === 'function' ? (next as (p: T) => T)(prev) : next;
              if (Object.is(prev, v)) return;
              this._state.set(key, v);
              this.invalidate();
            };
            return [value, setter] as [T, (next: T | ((prev: T) => T)) => void];
          },
          invalidate: () => this.invalidate(),
          setRenderMode: (mode: 'shadow' | 'light' | 'none') => {
            this._renderMode = mode;
          },
        });
        this._mount(node as unknown as Node);
        if (!this._didCallMountCbs) {
          try {
            for (const cb of this._mountCallbacks) cb();
          } finally {
            this._didCallMountCbs = true;
            this._mountCallbacks = [];
          }
        }
      }

      attributeChangedCallback(
        _name: string,
        _oldValue: string | null,
        _newValue: string | null
      ): void {
        if (mapAttributesToProps) {
          const mapped = mapAttributesToProps(this._collectAttributes());
          this._props = Object.assign({}, this._props, mapped);
          const node = render(this._props as Props, {
            host: this,
            shadowRoot: this._shadow,
            setStyles: (input: StyleInput | StyleInput[]) => this._setStyles(input),
            updateHostMeta: (meta: HostMetadata) => this.setHostMeta(meta),
            setHostAttr: (name: string, value: string | null) => this._setOrRemove(name, value),
            onMount: (cb: () => void) => {
              if (!this._didCallMountCbs) this._mountCallbacks.push(cb);
            },
            onUnmount: (cb: () => void) => {
              if (!this._didCallMountCbs) this._unmountCallbacks.push(cb);
            },

            useState: <T>(key: string, init: () => T) => {
              const value = this._state.has(key) ? (this._state.get(key) as T) : (init() as T);
              if (!this._state.has(key)) this._state.set(key, value);
              const setter = (next: T | ((prev: T) => T)) => {
                const prev = this._state.get(key) as T;
                const v = typeof next === 'function' ? (next as (p: T) => T)(prev) : next;
                if (Object.is(prev, v)) return;
                this._state.set(key, v);
                this.invalidate();
              };
              return [value, setter] as [T, (next: T | ((prev: T) => T)) => void];
            },
            invalidate: () => this.invalidate(),
            setRenderMode: (mode: 'shadow' | 'light' | 'none') => {
              this._renderMode = mode;
            },
          });
          this._mount(node as unknown as Node);
        }
      }

      disconnectedCallback(): void {
        try {
          for (const cb of this._unmountCallbacks) cb();
        } finally {
          this._unmountCallbacks = [];
          // 스타일 정리(필요 시 재연결 시 재주입되도록)
          this._clearOldStyles();
          this._didCallMountCbs = false;
          this._state.clear();
          this._mountCallbacks = [];
          this._invalidateScheduled = false;
        }
      }

      public invalidate(): void {
        if (this._invalidateScheduled) return;
        this._invalidateScheduled = true;
        Promise.resolve().then(() => {
          this._invalidateScheduled = false;
          const ctor = this.constructor as typeof GeneratedElement;
          const node = ctor._renderer(this._props as Props, {
            host: this,
            shadowRoot: this._shadow,
            setStyles: (input: StyleInput | StyleInput[]) => this._setStyles(input),
            updateHostMeta: (meta: HostMetadata) => this.setHostMeta(meta),
            setHostAttr: (name: string, value: string | null) => this._setOrRemove(name, value),
            onMount: (cb: () => void) => {
              if (!this._didCallMountCbs) this._mountCallbacks.push(cb);
            },
            onUnmount: (cb: () => void) => {
              if (!this._didCallMountCbs) this._unmountCallbacks.push(cb);
            },

            useState: <T>(key: string, init: () => T) => {
              const value = this._state.has(key) ? (this._state.get(key) as T) : (init() as T);
              if (!this._state.has(key)) this._state.set(key, value);
              const setter = (next: T | ((prev: T) => T)) => {
                const prev = this._state.get(key) as T;
                const v = typeof next === 'function' ? (next as (p: T) => T)(prev) : next;
                if (Object.is(prev, v)) return;
                this._state.set(key, v);
                this.invalidate();
              };
              return [value, setter] as [T, (next: T | ((prev: T) => T)) => void];
            },
            invalidate: () => this.invalidate(),
            setRenderMode: (mode: 'shadow' | 'light' | 'none') => {
              this._renderMode = mode;
            },
          });
          this._mount(node as unknown as Node);
        });
      }

      private _collectAttributes(): AttributeRecord {
        const record: AttributeRecord = {};
        for (const attr of this.attributes) {
          record[attr.name] = attr.value;
        }
        return record;
      }

      private _mount(node: Node | null): void {
        // none 모드: 아무 것도 렌더하지 않음(ShadowRoot 생성도 안 함)
        if (this._renderMode === 'none') {
          this._clearOldStyles();
          const container = (this._shadow ?? this) as unknown as Node & ParentNode;
          const children = Array.from(container.childNodes);
          for (const child of children) container.removeChild(child);
          return;
        }
        const container: Node & ParentNode =
          this._renderMode === 'shadow'
            ? (this._ensureShadow() as unknown as Node & ParentNode)
            : (this as unknown as Node & ParentNode);
        // 기존에 renderer가 주입한 <style> 엘리먼트는 유지하고, 나머지 콘텐츠만 교체
        const styleSet = new Set(this._styleEls);
        const children = Array.from(container.childNodes);
        for (const child of children) {
          if (child.nodeName.toLowerCase() === 'style' && styleSet.has(child as HTMLStyleElement))
            continue;
          container.removeChild(child);
        }
        if (node) container.append(node);
      }

      // removed style resolution (styles moved to runtime ctx APIs)

      private _clearOldStyles(): void {
        if (this._shadow && 'adoptedStyleSheets' in this._shadow) {
          (this._shadow as any).adoptedStyleSheets = [] as CSSStyleSheet[];
        }
        for (const el of this._styleEls) {
          try {
            el.remove();
          } catch {}
        }
        this._styleEls = [];
        this._adoptedSheets = [];
        this._styleTextSet.clear();
      }

      // removed default style update (styles are added via ctx APIs only)

      private _normalizeInputs(input: StyleInput | StyleInput[]): StyleInput[] {
        return Array.isArray(input) ? input : [input];
      }

      // Append styles as <style> elements to ensure visibility in shadow DOM tree
      private _addStyles(input: StyleInput | StyleInput[]): void {
        const inputs = this._normalizeInputs(input);
        const newEls: HTMLStyleElement[] = [];

        for (const item of inputs) {
          if (typeof item === 'string') {
            const cssText = item;
            if (this._styleTextSet.has(cssText)) continue;
            const el = document.createElement('style');
            el.textContent = cssText;
            if (this._renderMode === 'none') continue;
            const container =
              this._renderMode === 'shadow'
                ? (this._ensureShadow() as unknown as Node & ParentNode)
                : (this as unknown as Node & ParentNode);
            container.append(el);
            newEls.push(el);
            this._styleTextSet.add(cssText);
          } else {
            // Try to serialize CSSStyleSheet to text
            let cssText = '';
            try {
              const rules = Array.from(item.cssRules ?? []);
              cssText = rules.map((r) => (r as CSSRule).cssText).join('\n');
            } catch {
              // Fallback: adopt if cannot serialize (still keeps it applied but not visible as <style>)
              if (this._renderMode === 'shadow') {
                const root = this._ensureShadow();
                const current = ((root as any).adoptedStyleSheets ?? []) as CSSStyleSheet[];
                if (!current.includes(item)) {
                  (root as any).adoptedStyleSheets = [...current, item];
                  this._adoptedSheets.push(item);
                }
              }
              continue;
            }
            if (this._styleTextSet.has(cssText)) continue;
            const el = document.createElement('style');
            el.textContent = cssText;
            if (this._renderMode === 'none') continue;
            const container2 =
              this._renderMode === 'shadow'
                ? (this._ensureShadow() as unknown as Node & ParentNode)
                : (this as unknown as Node & ParentNode);
            container2.append(el);
            newEls.push(el);
            this._styleTextSet.add(cssText);
          }
        }
        this._styleEls.push(...newEls);
      }

      // Replace styles entirely
      private _setStyles(input: StyleInput | StyleInput[]): void {
        this._clearOldStyles();
        this._addStyles(input);
      }

      // Public API: override host metadata at once
      public setHostMeta(meta: HostMetadata): void {
        if (meta.id !== undefined) this.id = meta.id;
        if (meta.class !== undefined) this.className = meta.class;
        if (meta.code !== undefined) this._setOrRemove('data-code', meta.code);
        if (meta.value !== undefined) this._setOrRemove('data-value', meta.value);
        if (meta.initial !== undefined)
          this._setOrRemove('data-initial', meta.initial ? 'true' : 'false');

        if (mapAttributesToProps) {
          this._props = mapAttributesToProps(this._collectAttributes());
          const node = (render as any)(this._props as Props, {
            host: this,
            shadowRoot: this._shadow,
            setStyles: (input: StyleInput | StyleInput[]) => this._setStyles(input),
            updateHostMeta: (meta: HostMetadata) => this.setHostMeta(meta),
            setHostAttr: (name: string, value: string | null) => this._setOrRemove(name, value),
          });
          this._mount(node as unknown as Node);
        }
      }

      private _setOrRemove(name: string, value: string | null): void {
        if (value === null) this.removeAttribute(name);
        else this.setAttribute(name, value);
      }
    }

    if (!customElements.get(tagName)) {
      customElements.define(tagName, GeneratedElement);
    }
  }
}

export function defineElement<Props>(
  tagName: `${string}-${string}`,
  render: (props: Props, ctx: RendererContext) => Node | null,
  options?: DefineElementOptions<Props>
): void {
  CustomElementFactory.define(tagName, render, options);
}
