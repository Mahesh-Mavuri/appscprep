import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CheckSquare, ChevronDown, Search, Square } from 'lucide-react';

/**
 * Reusable accessible cascading multi-select dropdown pill with search & Select All / Clear.
 * `selected` = [] represents "All options".
 */
export default function MultiSelectFilter({
  label,
  options = [],
  selected = [],
  onChange,
  placeholder = 'All',
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const rootRef = useRef(null);

  useEffect(() => {
    function handleOutside(e) {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    if (open) document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const selectedSet = useMemo(() => new Set(selected || []), [selected]);

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) =>
      `${o.label} ${o.value}`.toLowerCase().includes(q)
    );
  }, [options, query]);

  const summaryText = useMemo(() => {
    if (!selected || selected.length === 0) return `${placeholder} (${options.length})`;
    if (selected.length === 1) {
      const found = options.find((o) => o.value === selected[0]);
      return found ? found.label : selected[0];
    }
    return `${selected.length} selected`;
  }, [selected, options, placeholder]);

  function toggleValue(val) {
    const next = new Set(selectedSet);
    if (next.has(val)) next.delete(val);
    else next.add(val);
    onChange(Array.from(next));
  }

  return (
    <div ref={rootRef} style={{ position: 'relative' }}>
      {label && <label className="field-label">{label}</label>}
      <button
        type="button"
        className="select"
        onClick={() => setOpen((o) => !o)}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 6,
          textAlign: 'left',
          cursor: 'pointer',
          borderColor: selected.length > 0 ? 'var(--primary)' : undefined,
          fontWeight: selected.length > 0 ? 600 : 400,
        }}
      >
        <span
          style={{
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {summaryText}
        </span>
        <ChevronDown
          size={14}
          style={{
            flexShrink: 0,
            transform: open ? 'rotate(180deg)' : 'none',
            transition: 'transform 0.15s',
          }}
        />
      </button>

      {open && (
        <div
          className="card"
          style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            left: 0,
            right: 0,
            minWidth: 230,
            zIndex: 60,
            padding: 8,
            boxShadow: '0 10px 28px rgba(15, 23, 42, 0.18)',
          }}
        >
          {options.length > 6 && (
            <div style={{ position: 'relative', marginBottom: 6 }}>
              <Search
                size={13}
                style={{
                  position: 'absolute',
                  left: 9,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                }}
              />
              <input
                type="search"
                className="input"
                style={{ paddingLeft: 28, fontSize: '0.8rem', paddingBlock: 5 }}
                placeholder="Search options..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          )}

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: 6,
              paddingBottom: 6,
              marginBottom: 6,
              borderBottom: '1px solid var(--border)',
            }}
          >
            <button
              type="button"
              className="btn btn-sm"
              style={{ fontSize: '0.72rem', padding: '2px 7px' }}
              onClick={() => onChange([])}
            >
              All ({options.length})
            </button>
            <button
              type="button"
              className="btn btn-sm"
              style={{ fontSize: '0.72rem', padding: '2px 7px' }}
              onClick={() => onChange(filteredOptions.map((o) => o.value))}
            >
              Select Shown
            </button>
            {selected.length > 0 && (
              <button
                type="button"
                className="btn btn-sm"
                style={{ fontSize: '0.72rem', padding: '2px 7px' }}
                onClick={() => onChange([])}
              >
                Clear
              </button>
            )}
          </div>

          <div
            style={{
              maxHeight: 230,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
            }}
          >
            {filteredOptions.length === 0 ? (
              <div className="xs muted" style={{ padding: '6px 4px' }}>
                No matching options for current filters.
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isChecked = selectedSet.has(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => toggleValue(opt.value)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      width: '100%',
                      padding: '5px 6px',
                      borderRadius: 6,
                      border: 'none',
                      background: isChecked ? 'var(--primary-soft)' : 'transparent',
                      color: 'var(--text)',
                      cursor: 'pointer',
                      textAlign: 'left',
                      fontSize: '0.81rem',
                    }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                      {isChecked ? (
                        <CheckSquare size={14} style={{ color: 'var(--primary)', flexShrink: 0 }} />
                      ) : (
                        <Square size={14} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                      )}
                      <span
                        style={{
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {opt.label}
                      </span>
                    </span>
                    {opt.count != null && (
                      <span className="xs muted" style={{ flexShrink: 0 }}>
                        {opt.count}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
