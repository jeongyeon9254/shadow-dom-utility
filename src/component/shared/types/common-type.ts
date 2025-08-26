export const WIDGET_TYPE = {
  HELLO_ELEMENT: 'hello-element',
} as const;

export type WidgetType = (typeof WIDGET_TYPE)[keyof typeof WIDGET_TYPE];

export type DefaultWidgetProps = {
  dataCode?: string;
  dataValue?: string;
  dataInitial?: boolean;
  class?: string;
  id?: string;
};
