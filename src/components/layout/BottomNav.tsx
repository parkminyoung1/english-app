import { Icon } from '@/components/common/Icon';
import { NavLink } from 'react-router-dom';

const NAV_ITEMS = [
  { to: '/', label: '홈', icon: 'home' },
  { to: '/study', label: '학습', icon: 'cards' },
  { to: '/unknown', label: '모르는 단어', icon: 'bookmark' },
  { to: '/quiz', label: '퀴즈', icon: 'pencil' },
  { to: '/settings', label: '설정', icon: 'sliders' },
] as const;

export function BottomNav() {
  return (
    <nav className="bottom-nav" aria-label="주 메뉴">
      {NAV_ITEMS.map((item) => (
        <NavLink key={item.to} to={item.to} end={item.to === '/'} className="nav-item">
          <Icon name={item.icon} size={24} />
          <span className="nav-label">{item.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
