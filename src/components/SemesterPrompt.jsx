import { useState } from 'react';
import { Book } from 'lucide-react';

export default function SemesterPrompt({ onSelectSemester }) {
  const [semester, setSemester] = useState(1);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSelectSemester(semester);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden" role="dialog" aria-modal="true" aria-labelledby="semester-prompt-title">
        {/* Header */}
        <div className="bg-gradient-to-br from-indigo-600 to-purple-600 px-8 py-8 text-center">
          <div className="mx-auto h-16 w-16 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center mb-4 shadow-lg">
            <Book className="h-8 w-8 text-white" aria-hidden="true" />
          </div>
          <h2 id="semester-prompt-title" className="text-2xl font-bold text-white mb-2">
            Willkommen!
          </h2>
          <p className="text-indigo-100 text-sm">
            Wir legen gerade dieses aktuelle Semester fest
          </p>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="px-8 py-6">
          <div className="mb-6">
            <p id="semester-prompt-question" className="block text-sm font-semibold text-gray-700 mb-3">
              In wellem Semester bisch du aktuell?
            </p>
            <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-labelledby="semester-prompt-question">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                <button
                  key={sem}
                  type="button"
                  role="radio"
                  aria-checked={semester === sem}
                  onClick={() => setSemester(sem)}
                  className={`py-3 px-4 rounded-lg font-semibold transition-colors ${
                    semester === sem
                      ? 'bg-indigo-600 text-white shadow-md'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  S{sem}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3 px-4 bg-indigo-600 text-white font-semibold rounded-lg shadow-md hover:bg-indigo-700 transition-colors"
          >
            Weiter
          </button>
        </form>
      </div>
    </div>
  );
}
