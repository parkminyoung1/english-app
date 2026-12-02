const PIECE_COUNT = 28;
const COLOR_COUNT = 5;

/** 화면 위에서 떨어지는 색종이. 장식이라 화면 낭독기에는 읽히지 않는다. */
export function Confetti() {
  return (
    <div className="confetti" aria-hidden="true">
      {Array.from({ length: PIECE_COUNT }, (_, index) => (
        <span
          key={index}
          className={`confetti-piece confetti-color-${index % COLOR_COUNT}`}
          style={{
            // 조각마다 위치와 출발 시각을 다르게 한다 (값이 조각 번호로 정해져 CSS만으로는 줄 수 없다)
            left: `${(index * 37) % 100}%`,
            animationDelay: `${(index % 7) * 0.12}s`,
          }}
        />
      ))}
    </div>
  );
}
