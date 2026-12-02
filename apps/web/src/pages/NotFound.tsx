import { useNavigate } from 'react-router';
import { Page } from '../components/layout/Page';
import { Button, EmptyState } from '../components/ui';

/** 없는 주소로 들어왔을 때 */
export default function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <Page title="">
      <EmptyState
        icon="🍽️"
        title="페이지를 찾을 수 없어요"
        description="주소가 바뀌었거나 없는 페이지예요"
        action={<Button title="홈으로" block onClick={() => navigate('/')} />}
      />
    </Page>
  );
}
