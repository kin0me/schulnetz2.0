import React, { useEffect, useId, useState } from 'react';
import { Plus, Trash2, AlertTriangle } from 'lucide-react';
import { parseWeight, roundToHalfOrWhole } from '../services/calculationService';

/**
 * Component to simulate a semester average with planned assessments.
 */
export default function SemesterSimulatorCard({
  subject,
  currentGrades,
  plannedControls,
  onAddPlan,
  onRemovePlan,
  currentAverage,
  simulatedAverage,
  goalGrade,
  onGoalChange,
  computeRequired
}) {
  const uid = useId();
  const [grade, setGrade] = useState('');
  const [weight, setWeight] = useState('1');
  const [assumedWeight, setAssumedWeight] = useState('1');
  const [goalInput, setGoalInput] = useState(() => (
    Number.isFinite(goalGrade) ? Number(goalGrade).toFixed(1) : ''
  ));

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- keep input in sync with prop updates
    setGoalInput(Number.isFinite(goalGrade) ? Number(goalGrade).toFixed(1) : '');
  }, [goalGrade]);

  const parsedGoalInput = parseFloat(String(goalInput).replace(',', '.'));
  const effectiveGoal = Number.isFinite(parsedGoalInput)
    ? roundToHalfOrWhole(Math.min(6, Math.max(1, parsedGoalInput)))
    : goalGrade;
  const requiredTarget = Math.max(1, effectiveGoal - 0.25);

  const formatHalfStep = (value) => Number(value).toFixed(1);

  const handleAdd = (e) => {
    e?.preventDefault();
    if (!grade || !weight) return;
    const pw = parseWeight(weight);
    if (!isNaN(pw)) {
      onAddPlan(parseFloat(grade), pw);
      setGrade('');
      setWeight('1');
    }
  };

  // eslint-disable-next-line no-unused-vars
  const totalCurrentWeight = currentGrades.reduce((sum, g) => sum + parseWeight(g.weight ?? 1), 0);
  const totalPlannedWeight = (plannedControls || []).reduce((sum, p) => sum + parseWeight(p.weight ?? 1), 0);
  const requiredWithPlans = computeRequired(parseWeight(assumedWeight), requiredTarget);
  const roundedSimulatedAverage = roundToHalfOrWhole(simulatedAverage);

  return (
    <div className="min-w-0 border border-blue-200 rounded-xl p-4 bg-blue-50/70">
      <div className="flex items-start justify-between gap-3 mb-3">
        <h3 className="font-semibold text-gray-800 text-sm min-w-0 break-words">{subject}</h3>
        <div className="flex flex-col items-end gap-1">
          <div className="flex items-center gap-2">
            <label htmlFor={`${uid}-goal`} className="text-xs text-gray-600">Ziel</label>
            <input
              id={`${uid}-goal`}
              inputMode="decimal"
              type="number"
              step="0.5"
              min="1"
              max="6"
              value={goalInput}
              onChange={(e) => {
                setGoalInput(e.target.value);
                const value = parseFloat(e.target.value.replace(',', '.'));
                if (Number.isFinite(value) && Number.isInteger(value * 2)) {
                  onGoalChange(Math.min(6, Math.max(1, value)));
                }
              }}
              onFocus={(e) => e.target.select()}
              onBlur={() => {
                const raw = goalInput.trim();
                const value = parseFloat(raw.replace(',', '.'));
                if (!raw || !Number.isFinite(value)) {
                  setGoalInput(Number.isFinite(goalGrade) ? Number(goalGrade).toFixed(1) : '');
                  return;
                }
                const clamped = roundToHalfOrWhole(Math.min(6, Math.max(1, value)));
                onGoalChange(clamped);
                setGoalInput(formatHalfStep(clamped));
              }}
              className="w-16 p-1.5 border border-indigo-300 rounded-md text-sm font-bold text-center bg-white"
            />
          </div>
          <div className="text-xs text-gray-600" title="Ab diesem Schnitt wird auf das Ziel gerundet">
            berechnet für {requiredTarget.toFixed(2)}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 mb-3 text-xs">
        <div>
          <div className="text-gray-600">Aktueller Schnitt</div>
          <div className="font-bold text-lg text-blue-900">
            {currentAverage?.toFixed(1) || '-'}
          </div>
          <div className="text-gray-600 text-xs">
            {currentGrades.length} {currentGrades.length === 1 ? 'Note' : 'Noten'}
          </div>
        </div>
        <div>
          <div className="text-gray-600">Benötigte Note</div>
          <div className={`font-bold text-lg ${
            requiredWithPlans && (requiredWithPlans < 1 || requiredWithPlans > 6)
              ? 'text-orange-600'
              : requiredWithPlans && requiredWithPlans <= 4
                ? 'text-green-600'
                : 'text-blue-900'
          }`}>
            {requiredWithPlans?.toFixed(2) || '-'}
          </div>
          <div className="flex items-center gap-2 mt-1">
            <label htmlFor={`${uid}-assumed-weight`} className="text-gray-600 text-xs">bei Gewicht</label>
            <input
              id={`${uid}-assumed-weight`}
              inputMode="decimal"
              type="text"
              value={assumedWeight}
              onChange={(e) => setAssumedWeight(e.target.value)}
              onFocus={(e) => e.target.select()}
              className="w-16 p-1.5 border border-gray-300 rounded-md text-xs bg-white"
            />
          </div>
        </div>
      </div>

      {requiredWithPlans && (requiredWithPlans < 1 || requiredWithPlans > 6) && (
        <div className="mb-3 p-2 bg-orange-100 rounded-md text-xs text-orange-900 flex items-center gap-1.5" role="status">
          <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
          Ziel {requiredWithPlans < 1 ? 'bereits erreicht' : 'nicht erreichbar'}
        </div>
      )}

      <div className="border-t border-blue-200 pt-3 mt-3">
        <p className="text-xs text-gray-700 mb-2 font-semibold">
          Geplante Prüfung hinzufügen
        </p>
        <form onSubmit={handleAdd} className="flex gap-2 mb-2">
          <input
            type="number"
            step="0.5"
            min="1"
            max="6"
            inputMode="decimal"
            placeholder="Note"
            aria-label="Geplante Note"
            value={grade}
            onChange={(e) => setGrade(e.target.value)}
            onFocus={(e) => e.target.select()}
            className="flex-1 min-w-0 p-2 border border-gray-300 rounded-md text-sm bg-white"
          />
          <input
            type="text"
            inputMode="decimal"
            placeholder="Gewicht"
            aria-label="Gewichtung der geplanten Prüfung"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            onFocus={(e) => e.target.select()}
            className="w-20 p-2 border border-gray-300 rounded-md text-sm bg-white"
          />
          <button
            type="submit"
            disabled={!grade}
            className="h-[38px] w-[38px] flex-shrink-0 inline-flex items-center justify-center bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed"
            aria-label="Geplante Prüfung hinzufügen"
            title="Geplante Prüfung hinzufügen"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
          </button>
        </form>

        {plannedControls?.length > 0 && (
          <div className="mb-3">
            <div className="text-xs text-gray-600 mb-1">
              Geplante Nachweise (Σ Gewicht: {totalPlannedWeight.toFixed(1)})
            </div>
            <ul className="space-y-1">
              {plannedControls.map(p => (
                <li
                  key={p.id}
                  className="flex items-center justify-between text-xs bg-white rounded-md pl-2 border border-blue-100"
                >
                  <span>Note {p.grade.toFixed(1)} × {p.weight}</span>
                  <button
                    type="button"
                    onClick={() => onRemovePlan(p.id)}
                    className="text-red-600 hover:text-red-800 hover:bg-red-50 h-9 w-9 inline-flex items-center justify-center rounded-md"
                    aria-label={`Geplante Note ${p.grade.toFixed(1)} löschen`}
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {Number.isFinite(simulatedAverage) && (
          <div role="status" className={`text-center p-3 rounded-lg font-bold ${
            roundedSimulatedAverage >= effectiveGoal
              ? 'bg-green-100 text-green-800'
              : 'bg-orange-100 text-orange-800'
          }`}>
            Simulierter Durchschnitt: {simulatedAverage.toFixed(2)} → {roundedSimulatedAverage.toFixed(1)}
          </div>
        )}
      </div>
    </div>
  );
}
