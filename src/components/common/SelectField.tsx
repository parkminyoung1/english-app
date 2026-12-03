interface SelectOption<T extends string> {
  value: T;
  label: string;
}

interface SelectFieldProps<T extends string> {
  id: string;
  label: string;
  options: SelectOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

/** 레벨처럼 고를 것이 많아질 수 있는 항목을 목록에서 고르게 한다 */
export function SelectField<T extends string>({
  id,
  label,
  options,
  value,
  onChange,
}: SelectFieldProps<T>) {
  const handleChange = (next: string) => {
    const picked = options.find((option) => option.value === next);
    if (picked !== undefined) onChange(picked.value);
  };

  return (
    <div className="select-field">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value} onChange={(event) => handleChange(event.target.value)}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
