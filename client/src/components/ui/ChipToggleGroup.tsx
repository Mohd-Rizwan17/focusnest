interface ChipToggleGroupProps {
  legend: string;
  options: readonly { id: string; label: string }[];
  selected: string[];
  onChange: (selected: string[]) => void;
  error?: string;
}

export default function ChipToggleGroup({
  legend,
  options,
  selected,
  onChange,
  error,
}: ChipToggleGroupProps) {
  const toggle = (id: string) =>
    onChange(selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id]);

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-xs font-medium text-ink">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const pressed = selected.includes(option.id);
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={pressed}
              onClick={() => toggle(option.id)}
              className={`h-11 rounded-full border px-4 text-sm transition-colors ${
                pressed
                  ? "border-action bg-action-tint text-action-tint-text"
                  : "border-line bg-card text-ink hover:bg-ground"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
}
