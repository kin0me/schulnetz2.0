import React from 'react';
import { CheckCircle, XCircle, AlertTriangle } from 'lucide-react';

/**
 * Komponente zum Aazeige vom Promotionsstatus (BM1).
 */
export default function PromotionStatus({ promotionStatus, title = "Promotionsstatus" }) {
  if (!promotionStatus || promotionStatus.average === null) {
    return null;
  }

  const { average, deficit, insufficientCount, isPromoted, conditions } = promotionStatus;

  const getStatusIcon = (isOk) => {
    if (isOk) return <CheckCircle className="w-5 h-5 text-green-600" aria-label="erfüllt" />;
    return <XCircle className="w-5 h-5 text-red-600" aria-label="nicht erfüllt" />;
  };

  const getStatusColor = (isOk) => {
    return isOk ? 'bg-green-50 border-green-300 text-green-800' : 'bg-red-50 border-red-300 text-red-800';
  };

  return (
    <section className="bg-white rounded-xl border border-gray-200 p-4 sm:p-6 mb-6" aria-label={title}>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
        <h3 className="text-base sm:text-lg font-semibold text-gray-800">{title}</h3>
        <div className={`inline-flex items-center gap-1.5 self-start px-3 py-1.5 rounded-full font-bold text-sm whitespace-nowrap ${
          isPromoted 
            ? 'bg-green-100 text-green-800' 
            : 'bg-red-100 text-red-800'
        }`}>
          {isPromoted ? <CheckCircle className="w-4 h-4" aria-hidden="true" /> : <XCircle className="w-4 h-4" aria-hidden="true" />}
          {isPromoted ? 'Promoviert' : 'Nicht promoviert'}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Condition 1: Overall average */}
        <div className={`border rounded-lg p-4 ${getStatusColor(conditions.averageOk)}`}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold">Gesamtdurchschnitt</span>
            {getStatusIcon(conditions.averageOk)}
          </div>
          <div className="text-2xl font-bold">{average.toFixed(1)}</div>
          <div className="text-xs mt-1">
            {conditions.averageOk ? 'Ziel: ≥ 4.0' : 'Ziel: ≥ 4.0 – nicht erreicht'}
          </div>
          <div className="text-xs opacity-80 mt-1">
            (IDAF ausgenommen, auf Zehntel gerundet)
          </div>
        </div>

        {/* Condition 2: Total deficit */}
        <div className={`border rounded-lg p-4 ${getStatusColor(conditions.deficitOk)}`}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold">Gesamtdefizit</span>
            {getStatusIcon(conditions.deficitOk)}
          </div>
          <div className="text-2xl font-bold">{deficit.toFixed(1)}</div>
          <div className="text-xs mt-1">
            {conditions.deficitOk ? 'Grenze: ≤ 2.0' : 'Grenze: ≤ 2.0 – überschritten'}
          </div>
          <div className="text-xs opacity-80 mt-1">
            Σ(4.0 - Note) für Noten &lt; 4
          </div>
        </div>

        {/* Condition 3: Insufficient grades */}
        <div className={`border rounded-lg p-4 ${getStatusColor(conditions.insufficientOk)}`}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold">Ungenügende Noten</span>
            {getStatusIcon(conditions.insufficientOk)}
          </div>
          <div className="text-2xl font-bold">{insufficientCount}</div>
          <div className="text-xs mt-1">
            {conditions.insufficientOk ? 'Grenze: ≤ 2' : 'Grenze: ≤ 2 – überschritten'}
          </div>
          <div className="text-xs opacity-80 mt-1">
            Anzahl Noten &lt; 4.0
          </div>
        </div>
      </div>

      {!isPromoted && (
        <div className="mt-4 p-3 bg-amber-50 border border-amber-300 rounded-lg flex items-start gap-2" role="alert">
          <AlertTriangle className="w-5 h-5 text-amber-700 flex-shrink-0 mt-0.5" aria-hidden="true" />
          <div className="text-sm text-amber-900">
            <strong>Warnung:</strong> Die Promotionsbedingungen sind nicht erfüllt.
            {!conditions.averageOk && ' Durchschnitt zu tief.'}
            {!conditions.deficitOk && ' Defizit zu hoch.'}
            {!conditions.insufficientOk && ' Zu viele ungenügende Noten.'}
          </div>
        </div>
      )}
    </section>
  );
}
