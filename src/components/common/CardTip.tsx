interface CardTipProps {
  /** 팁이 없는 카드면 아무것도 그리지 않는다 */
  tip?: string;
}

/** 카드에 붙은 원어민 팁. 플래시카드 뒷면과 틀린 퀴즈 문제 아래에 쓴다. */
export function CardTip({ tip }: CardTipProps) {
  if (!tip) return null;

  return (
    <aside className="card-tip" aria-label="원어민 팁">
      <p className="card-tip-title">원어민 팁</p>
      <p>{tip}</p>
    </aside>
  );
}
