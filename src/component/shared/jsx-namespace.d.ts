// Minimal, strongly-typed JSX namespace for DOM usage
// Avoids `any` by using `unknown` for pass-through attributes

type JSXChild = Node | Node[] | string | number | boolean | null | undefined;

declare global {
  namespace JSX {
    type Element = Node;
    interface ElementChildrenAttribute {
      children: 'children';
    }

    type Child = JSXChild;
    type Children = Child | Child[];
    type DOMStyle = Partial<CSSStyleDeclaration>;
    type RefCallback<E extends Element = Element> = (el: E) => void;

    type EventHandlers = {
      [K in keyof GlobalEventHandlersEventMap as `on${Capitalize<string & K>}`]?: (
        event: GlobalEventHandlersEventMap[K]
      ) => void;
    };

    type DOMProps<E extends Element = Element> = EventHandlers & {
      ref?: RefCallback<E>;
      class?: string;
      className?: string;
      style?: DOMStyle;
      part?: string;
      slot?: string;
      // style src import injection (string CSS content)
      styleSrc?: string;
      children?: Children;
      [key: string]: unknown;
    };

    type IntrinsicElements = {
      [K in keyof HTMLElementTagNameMap]: DOMProps<HTMLElementTagNameMap[K]>;
    } & {
      svg: DOMProps<SVGSVGElement>;
    };
  }
}

export {};
