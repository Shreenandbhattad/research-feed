"use client";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { SearchIcon, CloseIcon } from "../icons";

type Props = {
  search: (term: string) => void;
  current: string;
};

function Entry({ apply }: { apply: (q: string) => void }) {
  const params = useSearchParams();
  const mode = params.get("search"),
    q = params.get("q");
  useEffect(() => {
    if (mode || q) apply((q ?? "").slice(0, 100));
  }, [mode, q, apply]);
  return null;
}

export function SearchView({ search, current }: Props) {
  const [draft, setDraft] = useState(current);
  const [previous, setPrevious] = useState(current);
  if (current !== previous) {
    setPrevious(current);
    if (current || draft.length !== 1) setDraft(current);
  }
  const field = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const apply = useCallback(
    (value: string) => {
      clearTimeout(timer.current);
      setDraft(value);
      search(value.trim());
      if (!value) field.current?.focus();
    },
    [search],
  );
  const clear = () => {
    apply("");
    if (window.location.search) window.history.replaceState(null, "", "/");
  };
  return (
    <form
      className="research-search"
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        apply(draft);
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
          aria-label="Search topics, papers, articles and people"
          placeholder="Search topics, papers, articles or people"
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              clear();
            }
          }}
          onChange={(event) => {
            const value = event.target.value;
            setDraft(value);
            clearTimeout(timer.current);
            timer.current = setTimeout(() => search(value.trim()), 260);
          }}
        />
        {draft && (
          <button type="button" onClick={clear} aria-label="Clear search">
            <CloseIcon size={15} />
          </button>
        )}
      </div>
    </form>
  );
}
