"use client";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { SearchIcon, CloseIcon, UserIcon } from "../icons";

type Props = {
  search: (term: string) => void;
  people: boolean;
  onPeople: (people: boolean) => void;
  current: string;
  onTerm: (value: string) => void;
};

function Entry({ apply }: { apply: (people: boolean, q: string) => void }) {
  const params = useSearchParams();
  const mode = params.get("search"),
    q = params.get("q");
  useEffect(() => {
    if (mode || q) apply(mode === "people", (q ?? "").slice(0, 100));
  }, [mode, q, apply]);
  return null;
}

export function SearchView({ search, people, onPeople, current, onTerm }: Props) {
  const [draft, setDraft] = useState(current);
  const [previous, setPrevious] = useState(current);
  if (current !== previous) {
    setPrevious(current);
    if (!people && (current || draft.length !== 1)) setDraft(current);
  }
  const field = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const apply = useCallback(
    (toPeople: boolean, value: string) => {
      clearTimeout(timer.current);
      onPeople(toPeople);
      setDraft(value);
      onTerm(value);
      search(toPeople ? "" : value.trim());
      if (!value) field.current?.focus();
    },
    [onPeople, search, onTerm],
  );
  const clear = () => {
    apply(false, "");
    if (window.location.search) window.history.replaceState(null, "", "/");
  };
  return (
    <form
      className="research-search"
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        apply(people, draft);
        field.current?.blur();
      }}
    >
      <Suspense fallback={null}>
        <Entry apply={apply} />
      </Suspense>
      <div className="finder-field">
        <button type="submit" aria-label="Search">
          <SearchIcon size={17} />
        </button>
        <input
          ref={field}
          type="search"
          value={draft}
          maxLength={100}
          autoComplete="off"
          aria-label={people ? "Search people" : "Search research"}
          placeholder={people ? "Name or @username" : "Topic, paper or author"}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              clear();
            }
          }}
          onChange={(event) => {
            const value = event.target.value;
            setDraft(value);
            if (people) onTerm(value);
            clearTimeout(timer.current);
            if (!people) timer.current = setTimeout(() => search(value.trim()), 260);
          }}
        />
        {(draft || people) && (
          <button type="button" onClick={clear} aria-label="Clear search">
            <CloseIcon size={15} />
          </button>
        )}
      </div>
      <button
        type="button"
        className="mac-btn"
        aria-pressed={people}
        onClick={() => {
          const next = !people;
          apply(next, draft);
          if (window.location.search) window.history.replaceState(null, "", "/");
          field.current?.focus();
        }}
      >
        <UserIcon size={14} /> People
      </button>
    </form>
  );
}
