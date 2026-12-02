import { GRADE, GRADE_LABEL } from '@/lib/sm2';
import type { Grade } from '@/lib/sm2';

const GRADE_HINT: Record<Grade, string> = {
  again: '오늘 다시',
  hard: '조금 뒤에',
  good: '한참 뒤에',
};

const GRADES: Grade[] = [GRADE.AGAIN, GRADE.HARD, GRADE.GOOD];

interface GradeButtonsProps {
  disabled: boolean;
  /** 입력한 답으로 미리 골라 둔 평가. 눌러야 저장된다. */
  suggested: Grade | null;
  onGrade: (grade: Grade) => void;
}

export function GradeButtons({ disabled, suggested, onGrade }: GradeButtonsProps) {
  return (
    <>
      <div className="grade-buttons" role="group" aria-label="얼마나 아는지 평가">
        {GRADES.map((grade) => {
          const isSuggested = grade === suggested;
          return (
            <button
              key={grade}
              type="button"
              className={`btn grade grade-${grade}${isSuggested ? ' grade-suggested' : ''}`}
              disabled={disabled}
              aria-pressed={isSuggested}
              onClick={() => onGrade(grade)}
            >
              <strong>
                {isSuggested && <span aria-hidden="true">✔ </span>}
                {GRADE_LABEL[grade]}
              </strong>
              <small>{GRADE_HINT[grade]}</small>
            </button>
          );
        })}
      </div>
      {suggested !== null && (
        <p className="hint center">
          쓴 답에 맞춰 ‘{GRADE_LABEL[suggested]}’를 골라 두었어요. 눌러야 저장돼요. 다른 것을 눌러도
          돼요.
        </p>
      )}
    </>
  );
}
