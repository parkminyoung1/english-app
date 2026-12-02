import { NavLink } from 'react-router-dom';

const NAV_ITEMS = [
  { to: '/', label: '홈', icon: '🏠' },
  { to: '/study', label: '학습', icon: '📖' },
  { to: '/unknown', label: '모르는 단어', icon: '📌' },
  { to: '/quiz', label: '퀴즈', icon: '✏️' },
  { to: '/settings', label: '설정', icon: '⚙️' },
] as const;

export function BottomNav() {
  return (
    <nav className="bottom-nav" aria-label="주 메뉴">
      {NAV_ITEMS.map((item) => (
        <NavLink key={item.to} to={item.to} end={item.to === '/'} className="nav-item">
          <span aria-hidden="true" className="nav-icon">
            {item.icon}
          </span>
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}
