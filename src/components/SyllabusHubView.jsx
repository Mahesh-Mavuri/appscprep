import React, { useEffect, useState } from 'react';
import { BookMarked, BookOpen, Layers } from 'lucide-react';
import ReferencesView from './ReferencesView';
import SourcesView from './SourcesView';
import SyllabusView from './SyllabusView';

/**
 * Unified Syllabus & Reference Books Workspace combining:
 *   1. 3-Tier Topic References (references)
 *   2. Clause-by-Clause Granular Syllabus (clauses)
 *   3. Authoritative Textbooks & Drive Portals (sources)
 */
export default function SyllabusHubView({
  initialSubView = 'references',
  syllabus,
  sources,
  questions,
  progress,
  driveConfig,
  syllabusFocus,
  sourceFocusId,
  onClearSyllabusFocus,
  onClearSourceFocus,
  onToggleUnitCompleted,
  onSelectUnitForPyqs,
  onSelectSourceForPyqs,
  onFocusSyllabusUnit,
  onFocusSourceId,
}) {
  const [subView, setSubView] = useState(initialSubView || 'references');

  useEffect(() => {
    if (syllabusFocus) setSubView('clauses');
  }, [syllabusFocus]);

  useEffect(() => {
    if (sourceFocusId) setSubView('sources');
  }, [sourceFocusId]);

  useEffect(() => {
    if (initialSubView) setSubView(initialSubView);
  }, [initialSubView]);

  return (
    <div>
      {/* Unified Workspace Sub-Navigation */}
      <div
        className="card card-pad"
        style={{
          marginBottom: 14,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
        }}
      >
        <div>
          <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>
            Syllabus, References &amp; Drive Books Hub
          </div>
          <div className="xs muted">
            Switch between 3-tier topic references, exact 2026 syllabus clauses, and authoritative textbooks/Drive portals in one place.
          </div>
        </div>

        <div className="tabs-scroll" style={{ marginBottom: 0 }}>
          <button
            type="button"
            className={`tab-btn ${subView === 'references' ? 'active' : ''}`}
            onClick={() => setSubView('references')}
          >
            <BookMarked size={14} />
            References
          </button>
          <button
            type="button"
            className={`tab-btn ${subView === 'clauses' ? 'active' : ''}`}
            onClick={() => setSubView('clauses')}
          >
            <Layers size={14} />
            Syllabus Clauses
          </button>
          <button
            type="button"
            className={`tab-btn ${subView === 'sources' ? 'active' : ''}`}
            onClick={() => setSubView('sources')}
          >
            <BookOpen size={14} />
            Sources &amp; Drive Books
          </button>
        </div>
      </div>

      {subView === 'references' && (
        <ReferencesView
          syllabus={syllabus}
          sources={sources}
          questions={questions}
          progress={progress}
          driveConfig={driveConfig}
          onToggleUnitCompleted={onToggleUnitCompleted}
          onSelectUnitForPyqs={onSelectUnitForPyqs}
          onJumpToSyllabusUnit={(examId, unitId) => {
            onFocusSyllabusUnit?.(examId, unitId);
            setSubView('clauses');
          }}
          onJumpToSource={(sourceId) => {
            onFocusSourceId?.(sourceId);
            setSubView('sources');
          }}
        />
      )}

      {subView === 'clauses' && (
        <SyllabusView
          syllabus={syllabus}
          questions={questions}
          sources={sources}
          progress={progress}
          driveConfig={driveConfig}
          onToggleUnitCompleted={onToggleUnitCompleted}
          focusTarget={syllabusFocus}
          onClearFocus={onClearSyllabusFocus}
          onSelectUnitForPyqs={onSelectUnitForPyqs}
          onJumpToSource={(sourceId) => {
            onFocusSourceId?.(sourceId);
            setSubView('sources');
          }}
        />
      )}

      {subView === 'sources' && (
        <SourcesView
          sources={sources}
          questions={questions}
          driveConfig={driveConfig}
          focusSourceId={sourceFocusId}
          onClearFocus={onClearSourceFocus}
          onSelectSourceForPyqs={onSelectSourceForPyqs}
        />
      )}
    </div>
  );
}
