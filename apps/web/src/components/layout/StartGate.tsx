import { Navigate, Outlet, useLocation } from 'react-router';
import { hasStarted } from '../../api/http';

/**
 * 이 기기에서 처음이면(로그인·게스트 기록이 없으면) 첫 화면으로. 게스트가 몰래 만들어지지 않게 앱 화면 전체를 감싼다.
 * 공유받은 주소(/recipe/1 등)는 기억해 뒀다가 "게스트로 시작"하면 그리로 보낸다
 */
export function StartGate() {
  const location = useLocation();
  return hasStarted() ? <Outlet /> : <Navigate to="/welcome" replace state={{ from: location.pathname + location.search }} />;
}
