import { WIDGET_TYPE, type DefaultWidgetProps } from '../shared/types/common-type';
import { defineElement } from '../shared/custom-element-factory';
import baseStyled from './style.css?raw';

defineElement<DefaultWidgetProps>(WIDGET_TYPE.HELLO_ELEMENT, (props, ctx) => {
  const { dataCode } = props;

  // 상태 관리: count
  const [loading, setLoading] = ctx.useState<boolean>('loading', () => true);
  const [count, setCount] = ctx.useState<number>('count', () => 1);
  const [list, setList] = ctx.useState<number[]>('list', () => [1, 2, 3]);
  const addcount = () => setCount((prev) => prev + 1);

  // 마운트/언마운트 콜백 사용 예시
  ctx.onMount(() => {
    console.log('HELLO_ELEMENT mounted');
  });

  ctx.onUnmount(() => {
    console.log('HELLO_ELEMENT unmounted');
  });

  ctx.setStyles(baseStyled);

  const addListItem = () => setList((prev) => [...prev, prev.length + 1]);

  if (loading) return null;

  return (
    <div class="container">
      {list.map((_label, idx) => (
        <p class="cccc" onClick={() => addcount()}>
          {idx}: {count}
        </p>
      ))}
      <p class="cccc">Hello, {dataCode}!</p>
      <p class="cccc">count: {count}</p>
    </div>
  );
});
