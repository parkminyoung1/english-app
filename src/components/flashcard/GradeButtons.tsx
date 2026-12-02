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
  onGrade: (grade: Grade) => void;
}

export function GradeButtons({ disabled, onGrade }: GradeButtonsProps) {
  return (
    <div className="grade-buttons" role="group" aria-label="얼마나 아는지 평가">
      {GRADES.map((grade) => (
        <button
          key={grade}
          type="button"
          className={`btn grade grade-${grade}`}
          disabled={disabled}
          onClick={() => onGrade(grade)}
        >
          <strong>{GRADE_LABEL[grade]}</strong>
          <small>{GRADE_HINT[grade]}</small>
        </button>
      ))}
    </div>
  );
}
