const ICON_PATHS = {
  home: ['M3 10.5 12 3l9 7.5', 'M5 9.5V20h14V9.5', 'M10 20v-6h4v6'],
  cards: [
    'M5 8h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z',
    'M7 8V6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2',
  ],
  bookmark: ['M6 4h12v17l-6-4.5L6 21z'],
  pencil: ['M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19l-4 1z', 'M14.5 6.5l3 3'],
  sliders: [
    'M4 7h9',
    'M19 7h1',
    'M16 4.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
    'M4 17h1',
    'M11 17h9',
    'M8 14.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
  ],
  speaker: ['M4 9.5v5h3.5L12 18V6L7.5 9.5H4z', 'M15.5 9a4 4 0 0 1 0 6', 'M18 6.5a7.5 7.5 0 0 1 0 11'],
  flame: [
    'M12 3c.5 3 4.5 5 4.5 10a4.5 4.5 0 0 1-9 0c0-1.8.8-3 1.8-4 .2 1.5 1 2.3 1.7 2.5C10.5 8.5 11 5.5 12 3z',
  ],
  map: ['M9 4 3 6.5V20l6-2.5 6 2.5 6-2.5V4l-6 2.5L9 4z', 'M9 4v13.5', 'M15 6.5V20'],
  cap: [
    'M2.5 9.5 12 5l9.5 4.5L12 14 2.5 9.5z',
    'M6.5 11.5V16c1.5 1.5 3.5 2 5.5 2s4-.5 5.5-2v-4.5',
    'M21.5 9.5V15',
  ],
  mic: [
    'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z',
    'M6 11a6 6 0 0 0 12 0',
    'M12 17v4',
    'M9 21h6',
  ],
  chat: ['M4 5h16v11H10l-5 4v-4H4z'],
} as const;

export type IconName = keyof typeof ICON_PATHS;

interface IconProps {
  name: IconName;
  /** 한 변의 길이(px) */
  size?: number;
  /** 선 대신 색을 채워 그린다 (큰 숫자 옆처럼 선이 가늘어 보이는 자리) */
  filled?: boolean;
}

/** 선으로 그린 장식용 아이콘. 뜻은 옆의 글자가 전하므로 화면 낭독기에서는 숨긴다. */
export function Icon({ name, size = 20, filled = false }: IconProps) {
  return (
    <svg
      className="icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {ICON_PATHS[name].map((path) => (
        <path key={path} d={path} />
      ))}
    </svg>
  );
}
