import { X } from "lucide-react";
import { useState } from "react";
import { Input } from "@/components/ui/input";

interface TagInputProps {
  id: string;
  value: string[];
  onChange: (value: string[]) => void;
  placeholder: string;
  suggestions?: string[];
  invalid?: boolean;
  describedBy?: string;
}

export function TagInput({ id, value, onChange, placeholder, suggestions = [], invalid = false, describedBy }: TagInputProps) {
  const [text, setText] = useState("");
  const add = (item: string) => {
    const next = item.trim();
    if (next && !value.some((existing) => existing.toLowerCase() === next.toLowerCase())) {
      onChange([...value, next]);
    }
    setText("");
  };
  const unused = suggestions.filter((suggestion) => !value.includes(suggestion));

  return (
    <div>
      <Input
        id={id}
        value={text}
        maxLength={60}
        placeholder={placeholder}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === ",") {
            event.preventDefault();
            add(text);
          }
        }}
        onBlur={() => {
          if (text) add(text);
        }}
      />
      {value.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {value.map((item) => (
            <span key={item} className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground">
              {item}
              <button type="button" aria-label={`Remove ${item}`} onClick={() => onChange(value.filter((existing) => existing !== item))}>
                <X className="size-3" />
              </button>
            </span>
          ))}
        </div>
      )}
      {unused.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {unused.map((suggestion) => (
            <button key={suggestion} type="button" onClick={() => add(suggestion)} className="rounded-full border px-2.5 py-1 text-xs text-muted-foreground hover:bg-muted">
              + {suggestion}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
