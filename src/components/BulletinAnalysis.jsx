import React from 'react';
import { Upload, Camera } from 'lucide-react';
import { formatSwissDate } from '../utils';

/**
 * Komponente zum Aazeige vom Resultat vo ere Zeugniss- oder SAL-Analyse.
 */
export default function BulletinAnalysis({
  isAnalyzing,
  analysisResult,
  onFileUpload,
  activeTab
}) {
  const isCurrent = activeTab === 'current';

  return (
    <section
      aria-label={isCurrent ? 'SAL scannen' : 'Zeugnis scannen'}
      className={`rounded-xl p-4 sm:p-6 mb-6 border ${isCurrent ? 'bg-blue-50/70 border-blue-200' : 'bg-purple-50/70 border-purple-200'}`}
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          {activeTab === 'current' ? (
            <>
              <Camera className="w-5 h-5 text-blue-600" />
              <h3 className="text-lg font-semibold text-gray-800">
                SAL scannen
              </h3>
            </>
          ) : (
            <>
              <Camera className="w-5 h-5 text-purple-600" />
                <h3 className="text-lg font-semibold text-gray-800">
                Zeugnis scannen
              </h3>
            </>
          )}
        </div>
      </div>

      <div className="mb-4">
        <label className={`flex flex-col items-center justify-center w-full min-h-[8rem] border-2 border-dashed border-gray-300 rounded-lg bg-white/70 hover:bg-white hover:border-gray-400 focus-within:ring-2 focus-within:ring-indigo-500 focus-within:ring-offset-2 transition-colors ${isAnalyzing ? 'cursor-wait opacity-60' : 'cursor-pointer'}`}>
          <div className="flex flex-col items-center justify-center py-5 px-4">
              {activeTab === 'current' ? (
                <>
                  <Upload className="w-8 h-8 text-gray-500 mb-2" aria-hidden="true" />
                  <p className="text-sm text-gray-600 text-center">
                    <span className="font-medium text-gray-800">Bild auswählen</span> (JPG, PNG)<br />
                    <span className="text-xs text-gray-600">oder Screenshot mit Cmd+V / Ctrl+V einfügen</span>
                    <span className="mt-1 block text-xs text-orange-700">Nicht zu stark herauszoomen, sonst wird der Scan ungenau.</span>
                  </p>
                </>
              ) : (
                <>
                  <Upload className="w-8 h-8 text-gray-500 mb-2" aria-hidden="true" />
                  <p className="text-sm text-gray-600 text-center">
                    <span className="font-medium text-gray-800">Datei auswählen</span> – Bild (JPG, PNG) oder PDF<br />
                    <span className="text-xs text-gray-600">oder Screenshot mit Cmd+V / Ctrl+V einfügen</span>
                    <span className="mt-1 block text-xs text-orange-700">Nicht zu stark herauszoomen, sonst wird der Scan ungenau.</span>
                  </p>
                </>
              )}
          </div>
            <input
              type="file"
              className="sr-only"
              accept={activeTab === 'current' ? 'image/*' : 'image/*,application/pdf'}
              onChange={(e) => onFileUpload(e, activeTab)}
              disabled={isAnalyzing}
            />
        </label>
      </div>

      <div role="status" aria-live="polite">
      {isAnalyzing && (
        <div className="flex items-center justify-center p-4 bg-blue-50 rounded-lg">
          <div className="animate-spin rounded-full h-6 w-6 border-2 border-blue-200 border-t-blue-600 mr-3" aria-hidden="true"></div>
          <span className="text-blue-700">Analyse läuft …</span>
        </div>
      )}

      {analysisResult && (
        <div className="mt-4">
          {analysisResult.error ? (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-800">
              <strong>Fehler:</strong> {analysisResult.error}
            </div>
          ) : analysisResult.message ? (
            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
              <div className="font-semibold text-green-800 mb-2">
                {analysisResult.message}
              </div>
              {analysisResult.controls?.length > 0 && (
                <div className="space-y-2 text-sm text-green-700">
                  {analysisResult.controls.map((control, idx) => (
                    <div key={idx} className="bg-white rounded p-2">
                      {/* Mobile: 2 lignes */}
                      <div className="md:hidden">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-semibold text-green-800 text-xs">{control.subject}</span>
                          <span className="font-bold text-green-700 text-lg">{control.grade}</span>
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-gray-700 truncate flex-1 mr-2">{control.name}</span>
                          <span className="text-gray-500 whitespace-nowrap">{formatSwissDate(control.date)}</span>
                        </div>
                      </div>
                      {/* Desktop: 1 ligne */}
                      <div className="hidden md:flex items-center justify-between">
                        <span className="font-medium text-green-800 w-48 flex-shrink-0">{control.subject}</span>
                        <span className="text-gray-700 flex-1 px-4 text-left">{control.name}</span>
                        <span className="font-bold text-green-700 w-16 text-right flex-shrink-0">{control.grade}</span>
                        <span className="text-gray-500 text-xs w-24 text-right flex-shrink-0">{formatSwissDate(control.date)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {analysisResult.semesters?.length > 0 && (
                <div className="space-y-2 text-sm text-green-700">
                  {analysisResult.semesters.map(({ semester, mappedGrades }, idx) => (
                    <div key={`${semester}-${idx}`} className="bg-white rounded p-2">
                      <div className="font-semibold text-green-800 mb-1">S{semester}</div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-1">
                        {Object.entries(mappedGrades || {}).map(([subject, grade]) => (
                          <div key={subject} className="flex justify-between gap-3">
                            <span className="text-gray-700 truncate">{subject}</span>
                            <span className="font-bold text-green-700">{Number(grade).toFixed(1)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : analysisResult.grades ? (
            <div className="p-4 bg-purple-50 border border-purple-200 rounded-lg">
              <div className="font-semibold text-purple-800 mb-2">
                Zeugnis S{analysisResult.semester} analysiert
              </div>
              <div className="grid grid-cols-2 gap-2 text-sm">
                {Object.entries(analysisResult.grades).map(([subject, grade]) => (
                  <div key={subject} className="flex justify-between bg-white rounded p-2">
                    <span className="text-gray-700">{subject}</span>
                    <span className="font-bold text-purple-700">{grade.toFixed(1)}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      )}
      </div>
    </section>
  );
}
