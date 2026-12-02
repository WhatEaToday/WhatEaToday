import { Page } from './layout/Page';
import styles from './ScreenPlaceholder.module.css';

type Props = {
  title: string;
  /** 이 화면에서 만들 것. 구현하면 이 컴포넌트를 지운다. */
  todo: string[];
  owner: string;
  back?: boolean;
};

/** 아직 구현하지 않은 화면 자리 표시. 담당자와 할 일을 보여 준다. */
export function ScreenPlaceholder({ title, todo, owner, back }: Props) {
  return (
    <Page title={title} back={back}>
      <p className={styles.owner}>담당: {owner}</p>
      <ul className={styles.list}>
        {todo.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </Page>
  );
}
