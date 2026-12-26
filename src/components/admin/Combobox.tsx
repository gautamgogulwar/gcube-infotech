"use client";

import { useId, useMemo, useRef, useState } from "react";
import { IconChevronDown, IconX } from "@/components/Icons";

/**
 * Text field with a suggestion list (replaces <input list=datalist>).
 * A native datalist only shows options matching the current text, so once "HP" was chosen the
 * arrow showed nothing else until the text was deleted. Here the arrow always lists every option,
 * typing filters it, a clear button empties the field, and free text is still allowed.
 */
export function Combobox({
  id,
  value,
  onChange,
  options,
  placeholder,
  maxLength,
  invalid,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  options: readonly string[];
  placeholder?: string;
  maxLength?: number;
  invalid?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState(false); // filter only after the user types
  const [active, setActive] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();

  const shown = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!typed || !q) return [...options];
    const starts = options.filter((o) => o.toLowerCase().startsWith(q));
    const contains = options.filter((o) => !o.toLowerCase().startsWith(q) && o.toLowerCase().includes(q));
    return [...starts, ...contains];
  }, [options, value, typed]);

  const openList = (all: boolean) => {
    if (all) setTyped(false);
    setOpen(true);
    const i = options.findIndex((o) => o.toLowerCase() === value.trim().toLowerCase());
    setActive(all ? i : -1);
  };

  const choose = (v: string) => {
    onChange(v);
    setOpen(false);
    setTyped(false);
    setActive(-1);
    document.getElementById(id)?.focus();
  };

  const move = (d: number) => {
    if (!open) return openList(true);
    if (!shown.length) return;
    const next = (active + d + shown.length) % shown.length;
    setActive(next);
    listRef.current?.children[next]?.scrollIntoView({ block: "nearest" });
  };

  return (
    <div className={`combo${open ? " open" : ""}${invalid ? " invalid" : ""}`}>
      <input
        ref={inputRef}
        id={id}
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
        autoComplete="off"
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        onChange={(e) => {
          onChange(e.target.value);
          setTyped(true);
          setOpen(true);
          setActive(-1);
        }}
        onClick={() => !open && openList(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
          else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
          else if (e.key === "Enter" && open && active >= 0 && shown[active]) { e.preventDefault(); choose(shown[active]); }
          else if (e.key === "Escape" && open) { e.preventDefault(); e.stopPropagation(); setOpen(false); }
          else if (e.key === "Home" && open) { e.preventDefault(); setActive(0); }
          else if (e.key === "End" && open) { e.preventDefault(); setActive(shown.length - 1); }
        }}
      />
      <div className="combo__btns">
        {value && (
          <button
            type="button"
            className="combo__btn"
            aria-label="Clear"
            tabIndex={-1}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => { onChange(""); setTyped(false); openList(true); inputRef.current?.focus(); }}
          >
            <IconX />
          </button>
        )}
        <button
          type="button"
          className="combo__btn combo__toggle"
          aria-label={open ? "Hide options" : "Show options"}
          tabIndex={-1}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => { if (open) setOpen(false); else { openList(true); inputRef.current?.focus(); } }}
        >
          <IconChevronDown />
        </button>
      </div>
      {open && (
        <ul className="combo__list" role="listbox" id={listId} ref={listRef}>
          {shown.length ? (
            shown.map((o, i) => (
              <li
                key={o}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={o.toLowerCase() === value.trim().toLowerCase()}
                className={i === active ? "active" : undefined}
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(o)}
              >
                {o}
              </li>
            ))
          ) : (
            <li className="combo__none" aria-disabled>Not in the list — “{value.trim()}” will be used as typed</li>
          )}
        </ul>
      )}
    </div>
  );
}
