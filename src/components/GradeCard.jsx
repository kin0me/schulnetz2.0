import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { formatSwissDate } from '../utils';

const inputClass = 'p-2 border border-gray-300 rounded-md text-sm bg-white focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30';

/**
 * Component to display and manage grades for a subject.
 */
export default function GradeCard({
  subject,
  title = subject,
  grades = [],
  onAddGrade,
  onRemoveGrade,
  semesterAverage,
  exactAverage = null,
  fixedWeight = null,
  hideWeightInput = false,
  containerClassName = '',
  titleActions = null,
  gradeStep = '0.5',
  gradeDecimals = 1
}) {
  const [newGrade, setNewGrade] = useState('');
  const [weight, setWeight] = useState('1');
  const [newDate, setNewDate] = useState('');
  const [newName, setNewName] = useState('');

  const handleAdd = (e) => {
    e?.preventDefault();
    if (!newGrade || (!hideWeightInput && !weight)) return;
    const rawGrade = parseFloat(String(newGrade).replace(',', '.'));
    if (!Number.isFinite(rawGrade)) return;
    const clampedGrade = Math.min(6, Math.max(1, rawGrade));
    // Format date to Swiss format if provided
    const formattedDate = newDate ? formatSwissDate(newDate) : null;
    onAddGrade(subject, clampedGrade, fixedWeight ?? weight, formattedDate, newName || null);
    setNewGrade('');
    setWeight('1');
    setNewDate('');
    setNewName('');
  };

  const formatGrade = (grade) => {
    if (!Number.isFinite(grade)) return '-';
    return grade
      .toFixed(gradeDecimals)
      .replace(/(\.\d*?)0+$/, '$1')
      .replace(/\.$/, '');
  };

  return (
    <div className={`min-w-0 border border-blue-200 rounded-xl p-3 sm:p-4 bg-blue-50/70 ${containerClassName}`}>
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
          <h3 className="font-semibold text-gray-800 text-sm min-w-0 break-words" title={title}>{title}</h3>
          {titleActions && (
            <div className="flex items-center gap-1 flex-shrink-0">
              {titleActions}
            </div>
          )}
        </div>
        {Number.isFinite(semesterAverage) && (
          <div className="flex items-baseline gap-1.5 flex-shrink-0">
            <span className="text-xs text-gray-600" aria-hidden="true">Ø</span>
            <span className="sr-only">Durchschnitt</span>
            <span className={`font-bold text-lg ${
              semesterAverage >= 5.5 ? 'text-green-700' :
              semesterAverage >= 4.0 ? 'text-blue-700' :
              'text-red-700'
            }`}>
              {semesterAverage.toFixed(1)}
            </span>
            {Number.isFinite(exactAverage) && (
              <span className="text-xs font-semibold text-gray-600">
                ({exactAverage.toFixed(2)})
              </span>
            )}
          </div>
        )}
      </div>

      {grades.length > 0 && (
        <ul className="mb-3 space-y-1" aria-label={`Noten ${title}`}>
          {grades.map((g) => (
            <li
              key={g.id}
              className="flex items-center gap-2 text-xs bg-white rounded-md pl-2 border border-blue-100 min-w-0"
            >
              <span className="font-semibold text-sm text-gray-900 flex-shrink-0">{formatGrade(g.grade)}</span>
              <span className="text-gray-600 flex-shrink-0">× {g.displayWeight || g.weight}</span>
              {g.date && <span className="text-gray-600 hidden sm:inline flex-shrink-0">{g.date}</span>}
              <span className="text-gray-700 flex-1 truncate min-w-0">{g.name || ''}</span>
              <button
                type="button"
                onClick={() => onRemoveGrade(subject, g.id)}
                className="text-red-600 hover:text-red-800 hover:bg-red-50 flex-shrink-0 h-9 w-9 inline-flex items-center justify-center rounded-md"
                aria-label={`Note ${formatGrade(g.grade)}${g.name ? ` (${g.name})` : ''} löschen`}
                title="Note löschen"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={handleAdd} className="border-t border-blue-200 pt-3">
        <p className="text-xs text-gray-700 mb-2 font-semibold">
          Note hinzufügen
        </p>
        <div className="flex flex-wrap gap-2">
          <input
            type="number"
            inputMode="decimal"
            step={gradeStep}
            min="1"
            max="6"
            placeholder="Note"
            aria-label="Note"
            value={newGrade}
            onChange={(e) => setNewGrade(e.target.value)}
            onFocus={(e) => e.target.select()}
            className={`w-20 ${inputClass}`}
          />
          {!hideWeightInput && (
            <input
              type="text"
              inputMode="decimal"
              placeholder="Gew."
              aria-label="Gewichtung (z. B. 1, 0.5, 1/2 oder 50%)"
              title="Gewichtung (z. B. 1, 0.5, 1/2 oder 50%)"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              onFocus={(e) => e.target.select()}
              className={`w-14 text-center ${inputClass}`}
            />
          )}
          <input
            type="date"
            aria-label="Datum"
            value={newDate}
            onChange={(e) => setNewDate(e.target.value)}
            className={`flex-1 min-w-[7rem] sm:flex-none sm:w-36 ${inputClass}`}
          />
          <input
            type="text"
            placeholder="Thema"
            aria-label="Thema"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className={`flex-1 min-w-[6rem] ${inputClass}`}
          />
          <button
            type="submit"
            disabled={!newGrade}
            className="h-[38px] w-[38px] inline-flex items-center justify-center bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed"
            aria-label={`Note zu ${title} hinzufügen`}
            title="Note hinzufügen"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </form>
    </div>
  );
}
