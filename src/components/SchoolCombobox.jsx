import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  Building2,
  Check,
  ChevronDown,
  Loader2,
  Search,
  SearchX,
  X,
} from "lucide-react";
import EmptyState from "./EmptyState.jsx";

function getSchoolIdentity(school) {
  const code = String(school?.kod_sekolah || "")
    .trim()
    .toUpperCase();
  const ou = String(school?.kod_ou || "")
    .trim()
    .toUpperCase();
  const name = String(school?.nama_sekolah || "")
    .trim()
    .toUpperCase();
  return `${code}|${ou}|${name}`;
}

export default function SchoolCombobox({
  schools = [],
  selectedSchool = null,
  onSelectSchool = null,
  disabled = false,
  loading = false,
  inputRef = null,
  id = "school-search-input",
}) {
  const [query, setQuery] = useState(
    selectedSchool?.nama_sekolah ? String(selectedSchool.nama_sekolah) : "",
  );
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const containerRef = useRef(null);
  const localInputRef = useRef(null);
  const optionRefs = useRef(new Map());
  const clearedByTypingRef = useRef(false);
  const didMountRef = useRef(false);

  const labelId = useId();
  const listboxId = useId();
  const helperId = useId();

  const isDisabled = Boolean(disabled || loading);

  const validSchools = useMemo(() => {
    if (!Array.isArray(schools)) {
      return [];
    }
    return schools.filter(
      (school) => school && school.kod_ou && school.nama_sekolah,
    );
  }, [schools]);

  const selectedIdentity = useMemo(
    () => (selectedSchool ? getSchoolIdentity(selectedSchool) : ""),
    [selectedSchool],
  );

  const filteredSchools = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    const selectedName = selectedSchool?.nama_sekolah
      ? String(selectedSchool.nama_sekolah).trim().toLowerCase()
      : "";

    if (!trimmed || (selectedName && trimmed === selectedName)) {
      return validSchools;
    }

    return validSchools.filter((school) => {
      const nameMatch = String(school.nama_sekolah || "")
        .toLowerCase()
        .includes(trimmed);
      const ouMatch = String(school.kod_ou || "")
        .toLowerCase()
        .includes(trimmed);
      const codeMatch = String(school.kod_sekolah || "")
        .toLowerCase()
        .includes(trimmed);
      return nameMatch || ouMatch || codeMatch;
    });
  }, [query, selectedSchool, validSchools]);

  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }

    if (selectedSchool && selectedSchool.nama_sekolah) {
      setQuery(String(selectedSchool.nama_sekolah));
      clearedByTypingRef.current = false;
      return;
    }

    if (clearedByTypingRef.current) {
      clearedByTypingRef.current = false;
      return;
    }

    setQuery("");
  }, [selectedSchool]);

  useEffect(() => {
    if (isDisabled && isOpen) {
      setIsOpen(false);
      setActiveIndex(-1);
    }
  }, [isDisabled, isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    function handleOutsidePointer(event) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setIsOpen(false);
        setActiveIndex(-1);
      }
    }

    document.addEventListener("pointerdown", handleOutsidePointer);
    return () => {
      document.removeEventListener("pointerdown", handleOutsidePointer);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || activeIndex < 0) {
      return;
    }
    const targetNode = optionRefs.current.get(activeIndex);
    if (targetNode && typeof targetNode.scrollIntoView === "function") {
      targetNode.scrollIntoView({ block: "nearest" });
    }
  }, [activeIndex, isOpen]);

  function setMergedInputRef(node) {
    localInputRef.current = node;
    if (typeof inputRef === "function") {
      inputRef(node);
    } else if (inputRef && typeof inputRef === "object") {
      inputRef.current = node;
    }
  }

  function getOptionId(index) {
    return `${listboxId}-option-${index}`;
  }

  function handleSelectSchool(school) {
    clearedByTypingRef.current = false;
    setQuery(String(school.nama_sekolah || ""));
    setIsOpen(false);
    setActiveIndex(-1);
    if (typeof onSelectSchool === "function") {
      onSelectSchool(school);
    }
  }

  function handleClear() {
    clearedByTypingRef.current = false;
    setQuery("");
    setActiveIndex(-1);
    if (typeof onSelectSchool === "function") {
      onSelectSchool(null);
    }
    if (!isDisabled) {
      setIsOpen(true);
      localInputRef.current?.focus();
    }
  }

  function handleInputChange(event) {
    const nextValue = event.target.value;
    setQuery(nextValue);
    setIsOpen(true);
    setActiveIndex(0);

    if (selectedSchool && typeof onSelectSchool === "function") {
      clearedByTypingRef.current = true;
      onSelectSchool(null);
    }
  }

  function handleFocus() {
    if (isDisabled) {
      return;
    }
    setIsOpen(true);
    if (selectedIdentity) {
      const matchIndex = filteredSchools.findIndex(
        (school) => getSchoolIdentity(school) === selectedIdentity,
      );
      setActiveIndex(matchIndex >= 0 ? matchIndex : -1);
    }
  }

  function handleContainerBlur(event) {
    if (
      containerRef.current &&
      !containerRef.current.contains(event.relatedTarget)
    ) {
      setIsOpen(false);
      setActiveIndex(-1);
    }
  }

  function handleKeyDown(event) {
    if (isDisabled) {
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (filteredSchools.length === 0) {
        setIsOpen(true);
        setActiveIndex(-1);
        return;
      }
      if (!isOpen) {
        setIsOpen(true);
        const matchIndex = selectedIdentity
          ? filteredSchools.findIndex(
              (school) => getSchoolIdentity(school) === selectedIdentity,
            )
          : -1;
        setActiveIndex(matchIndex >= 0 ? matchIndex : 0);
        return;
      }
      setActiveIndex((prev) =>
        prev < filteredSchools.length - 1 ? prev + 1 : 0,
      );
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (filteredSchools.length === 0) {
        setIsOpen(true);
        setActiveIndex(-1);
        return;
      }
      if (!isOpen) {
        setIsOpen(true);
        setActiveIndex(filteredSchools.length - 1);
        return;
      }
      setActiveIndex((prev) =>
        prev > 0 ? prev - 1 : filteredSchools.length - 1,
      );
      return;
    }

    if (event.key === "Home" && isOpen && filteredSchools.length > 0) {
      event.preventDefault();
      setActiveIndex(0);
      return;
    }

    if (event.key === "End" && isOpen && filteredSchools.length > 0) {
      event.preventDefault();
      setActiveIndex(filteredSchools.length - 1);
      return;
    }

    if (event.key === "Enter" && isOpen) {
      event.preventDefault();
      if (activeIndex >= 0 && activeIndex < filteredSchools.length) {
        handleSelectSchool(filteredSchools[activeIndex]);
      } else if (filteredSchools.length === 1) {
        handleSelectSchool(filteredSchools[0]);
      }
      return;
    }

    if (event.key === "Escape" && isOpen) {
      event.preventDefault();
      event.stopPropagation();
      setIsOpen(false);
      setActiveIndex(-1);
    }
  }

  function handleOptionMouseDown(event, school) {
    event.preventDefault();
    handleSelectSchool(school);
  }

  const showClearButton = Boolean(selectedSchool || query) && !isDisabled;
  const activeDescendantId =
    isOpen && activeIndex >= 0 && activeIndex < filteredSchools.length
      ? getOptionId(activeIndex)
      : undefined;

  const placeholderText = loading
    ? "Memuatkan senarai sekolah..."
    : validSchools.length === 0
      ? "Senarai sekolah belum tersedia"
      : "Cari nama sekolah, kod sekolah atau OU...";

  return (
    <div
      ref={containerRef}
      onBlur={handleContainerBlur}
      className="relative space-y-2"
    >
      <div className="flex items-center justify-between gap-2">
        <label
          id={labelId}
          htmlFor={id}
          className="font-display text-sm font-semibold text-ink"
        >
          Pilih Sekolah Sasaran
        </label>
        {validSchools.length > 0 ? (
          <span className="inline-flex items-center rounded-full border border-border-subtle bg-surface-structural px-2 py-0.5 text-xs font-medium tabular-nums text-ink-muted">
            {validSchools.length} sekolah
          </span>
        ) : null}
      </div>

      <div className="relative">
        <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-ink-muted">
          {loading ? (
            <Loader2
              className="h-4 w-4 text-accent-primary motion-safe:animate-spin"
              aria-hidden="true"
            />
          ) : (
            <Search className="h-4 w-4" aria-hidden="true" />
          )}
        </span>

        <input
          ref={setMergedInputRef}
          id={id}
          type="text"
          role="combobox"
          value={query}
          disabled={isDisabled}
          autoComplete="off"
          spellCheck={false}
          aria-autocomplete="list"
          aria-expanded={isOpen}
          aria-controls={listboxId}
          aria-labelledby={labelId}
          aria-describedby={helperId}
          aria-activedescendant={activeDescendantId}
          placeholder={placeholderText}
          onChange={handleInputChange}
          onFocus={handleFocus}
          onKeyDown={handleKeyDown}
          className="w-full rounded-xl border border-border-strong bg-surface-elevated py-2.5 pr-11 pl-10 text-sm text-ink placeholder:text-ink-muted/75 transition focus:border-accent-primary disabled:cursor-not-allowed disabled:bg-surface-structural disabled:text-ink-muted"
        />

        <div className="absolute inset-y-0 right-0 flex items-center pr-2">
          {showClearButton ? (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Kosongkan pilihan sekolah"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted transition hover:bg-surface-structural hover:text-ink"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <span className="pointer-events-none inline-flex h-8 w-8 items-center justify-center text-ink-muted">
              <ChevronDown
                className={`h-4 w-4 transition-transform duration-150 ${
                  isOpen ? "rotate-180 text-accent-primary" : ""
                }`}
                aria-hidden="true"
              />
            </span>
          )}
        </div>

        {isOpen && !isDisabled ? (
          <ul
            id={listboxId}
            role="listbox"
            aria-labelledby={labelId}
            className="absolute z-30 mt-2 max-h-72 w-full overflow-y-auto overscroll-contain rounded-2xl border border-border-subtle bg-surface-elevated p-1.5 shadow-card-primary motion-safe:animate-fade-in"
          >
            {filteredSchools.length === 0 ? (
              <li role="presentation">
                <EmptyState
                  icon={SearchX}
                  title="Tiada sekolah dijumpai"
                  description="Cuba ejaan lain atau cari menggunakan kod sekolah dan kod OU."
                  tone="indigo"
                  compact
                />
              </li>
            ) : (
              filteredSchools.map((school, index) => {
                const identity = getSchoolIdentity(school);
                const isSelected = Boolean(
                  selectedIdentity && identity === selectedIdentity,
                );
                const isHighlighted = index === activeIndex;

                return (
                  <li
                    key={`${identity}-${index}`}
                    ref={(node) => {
                      if (node) {
                        optionRefs.current.set(index, node);
                      } else {
                        optionRefs.current.delete(index);
                      }
                    }}
                    id={getOptionId(index)}
                    role="option"
                    aria-selected={isSelected}
                    onMouseDown={(event) =>
                      handleOptionMouseDown(event, school)
                    }
                    onMouseEnter={() => setActiveIndex(index)}
                    className={`flex cursor-pointer items-start justify-between gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                      isHighlighted
                        ? "bg-card-tint-indigo text-ink"
                        : isSelected
                          ? "bg-accent-secondary-soft/70 text-ink"
                          : "text-ink hover:bg-surface-canvas"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-ink">
                        {school.nama_sekolah}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 font-mono text-xs text-ink-muted">
                        {school.kod_sekolah ? (
                          <span>Kod: {school.kod_sekolah}</span>
                        ) : null}
                        <span>OU: {school.kod_ou}</span>
                      </div>
                    </div>
                    {isSelected ? (
                      <Check
                        className="mt-0.5 h-4 w-4 shrink-0 text-accent-secondary"
                        aria-hidden="true"
                      />
                    ) : null}
                  </li>
                );
              })
            )}
          </ul>
        ) : null}
      </div>

      {selectedSchool ? (
        <div
          id={helperId}
          className="flex items-start gap-2.5 rounded-xl border border-accent-secondary/25 bg-card-tint-teal px-3 py-2.5 text-xs text-ink"
        >
          <Building2
            className="mt-0.5 h-4 w-4 shrink-0 text-accent-secondary"
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold text-ink">
              {selectedSchool.nama_sekolah}
            </p>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono text-ink-muted">
              {selectedSchool.kod_sekolah ? (
                <span>Kod: {selectedSchool.kod_sekolah}</span>
              ) : null}
              <span>OU: {selectedSchool.kod_ou}</span>
            </p>
          </div>
        </div>
      ) : (
        <p id={helperId} className="text-xs leading-relaxed text-ink-muted">
          Gunakan kekunci anak panah, Enter atau taip nama sekolah, kod sekolah
          dan kod OU.
        </p>
      )}
    </div>
  );
}
