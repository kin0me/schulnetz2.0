import React, { useState, useEffect, useRef } from 'react';
import { Book, Calculator, TrendingUp, Target, GraduationCap, LogOut, ChartNoAxesGantt, Binary, NotebookPen, Edit, X, Check, Camera, Upload, Trash2, ChevronDown, CircleHelp, CheckCircle, XCircle, AlertTriangle, PartyPopper } from 'lucide-react';
import { Joyride, ACTIONS, STATUS } from 'react-joyride';
import { BM_SUBJECTS, EXAM_COMPONENTS, EXAM_SUBJECTS, LEKTIONENTAFEL } from './constants';
import { GradeCard, SemesterSimulatorCard, BulletinAnalysis, PromotionStatus, AuthPanel, OnboardingSetup } from './components';
import AccountSettings from './components/AccountSettings';
import {
  useLoadData,
  useSaveData,
  useGradeCalculations,
  useBulletinAnalysis,
  useApprenticeshipCalculations,
  useOnboarding
} from './hooks';
import { useAuth } from './hooks/useAuth';
import { useDatabase } from './hooks/useDatabase';
import SemesterPrompt from './components/SemesterPrompt';
import { storage, formatSwissDate } from './utils';
import { analyzeBulletin } from './services/apiService';
import { createDuplicateChecker } from './utils/controls';

const DATENSCHUTZ_HASH = '#/datenschutz';

const swissDateToSQL = (swissDate) => {
  if (!swissDate || typeof swissDate !== 'string') return '';

  const parts = swissDate.split('.');
  if (parts.length !== 3) return '';

  const [day, month, year] = parts;

  if (!day || !month || !year) return '';
  if (day.length !== 2 || month.length !== 2 || year.length !== 4) return '';

  return `${year}-${month}-${day}`;
};

const sqlDateToSwiss = (sqlDate) => {
  if (!sqlDate || typeof sqlDate !== 'string') return '';

  // Extract only the date part (YYYY-MM-DD) from ISO format
  // Handles formats like "2025-12-09T00:00:00.000Z" -> "2025-12-09"
  const dateMatch = sqlDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!dateMatch) return '';

  const [, year, month, day] = dateMatch;

  if (!day || !month || !year) return '';

  return `${day}.${month}.${year}`;
};

const getStaticPageFromHash = (hash) => (
  hash === DATENSCHUTZ_HASH ? 'datenschutz' : null
);

const MiniFooter = () => (
  <footer className="py-6 text-center text-gray-600 text-sm flex-shrink-0">
    Made with ❤️ and 👾 by Kinomé. © 2025 {' '}
    <a href={DATENSCHUTZ_HASH} className="text-indigo-600 hover:underline">
      Datenschutz
    </a>
    {' '}·{' '}
    <a href="mailto:schulnetz2.0@kinome.one" className="text-indigo-600 hover:underline">
      Probleme oder Feedback
    </a>
  </footer>
);

const AuthBackdrop = ({ children, contentClassName = 'w-full max-w-xl' }) => (
  <div className="relative min-h-screen flex flex-col items-center justify-center px-4 pt-8 bg-gradient-to-br from-[#eef2ff] via-[#fdfbff] to-[#e5e4ff]">
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute -top-12 -right-6 h-64 w-64 rounded-full bg-indigo-200/50 blur-3xl" />
      <div className="absolute -bottom-16 -left-10 h-72 w-72 rounded-full bg-purple-200/40 blur-3xl" />
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-white/20 to-transparent" />
    </div>
    <div className={`relative z-10 flex flex-col items-center ${contentClassName}`}>
      <div className="flex-grow flex items-center justify-center w-full">
        {children}
      </div>
      <MiniFooter />
    </div>
  </div>
);

const DatenschutzPage = () => (
  <div className="min-h-screen bg-gradient-to-b from-[#f8f9ff] via-white to-[#eef2ff] py-6 sm:py-10 px-3">
    <div className="max-w-4xl mx-auto px-2 sm:px-4">
      <div className="bg-white rounded-2xl shadow-xl px-5 py-5 sm:px-8 sm:py-7 mb-6 border border-gray-100">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-sm font-medium text-indigo-700">Schulnetz 2.0</p>
            <h1 className="text-3xl font-bold text-gray-900 mt-1">Datenschutz</h1>
            <p className="text-sm text-gray-500 mt-2">Stand: 2. Juli 2026</p>
          </div>
          <a
            href="#/"
            className="inline-flex items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100"
          >
            Zur App
          </a>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-5 sm:p-8 space-y-8">
        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-gray-900">Verantwortliche Stelle</h2>
          <p className="text-gray-700 leading-7">
            Verantwortlich für die Datenverarbeitung in Schulnetz 2.0 ist Kinome. Bei Fragen zum Datenschutz kannst du dich an
            {' '}<a href="mailto:schulnetz2.0@kinome.one" className="text-indigo-600 hover:underline">schulnetz2.0@kinome.one</a>{' '}
            wenden.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-gray-900">Welche Daten gespeichert werden</h2>
          <p className="text-gray-700 leading-7">
            Schulnetz 2.0 speichert nur die Daten, die für die Nutzung der App notwendig sind. Dazu gehören insbesondere dein
            Benutzerkonto mit E-Mail-Adresse und Anzeigename sowie die von dir erfassten Schul-, BM- und EFZ-Noten,
            Simulationen, Ziele und zugehörige Eingaben innerhalb der App.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-gray-900">Zweck der Verarbeitung</h2>
          <p className="text-gray-700 leading-7">
            Die Daten werden ausschliesslich verwendet, um dir die Funktionen von Schulnetz 2.0 bereitzustellen: Speichern deiner
            Eingaben, Synchronisation zwischen Geräten, Berechnung von Durchschnitten und Simulationen sowie Verwaltung deines Kontos.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-gray-900">Speicherort und technische Umsetzung</h2>
          <p className="text-gray-700 leading-7">
            Die Daten werden mit Supabase gespeichert. Der verwendete Speicherstandort liegt in Zürich, Schweiz. Die Verarbeitung
            erfolgt über die technische Infrastruktur von Supabase, die für Authentifizierung und Datenbankfunktionen eingesetzt wird.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-gray-900">Weitergabe an Dritte</h2>
          <p className="text-gray-700 leading-7">
            Es erfolgt keine Weitergabe deiner Daten zu Werbezwecken. Eine Verarbeitung durch technische Dienstleister findet nur insoweit
            statt, wie sie für den Betrieb der App notwendig ist, insbesondere durch Supabase als Hosting- und Datenbankanbieter.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-gray-900">Deine Rechte</h2>
          <p className="text-gray-700 leading-7">
            Du kannst jederzeit Auskunft über die zu deiner Person gespeicherten Daten verlangen sowie die Berichtigung oder Löschung
            deiner Daten anfragen. Eine entsprechende Anfrage kannst du über die oben genannte Kontaktadresse stellen.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-gray-900">Änderungen</h2>
          <p className="text-gray-700 leading-7">
            Diese Datenschutzerklärung kann angepasst werden, wenn sich Funktionen der App oder die technische Infrastruktur ändern.
            Massgeblich ist jeweils die auf dieser Seite veröffentlichte Fassung.
          </p>
        </section>
      </div>

      <MiniFooter />
    </div>
  </div>
);

const LoadingState = () => (
  <div className="flex flex-col items-center gap-4 rounded-3xl bg-white/80 px-8 py-10 shadow-2xl backdrop-blur" role="status">
    <div className="h-14 w-14 rounded-full border-4 border-indigo-100 border-t-indigo-500 animate-spin" aria-hidden="true" />
    <div className="text-center">
      <p className="text-lg font-semibold text-gray-900">Session wird vorbereitet…</p>
      <p className="text-sm text-gray-600">Das dauert nur einen Moment</p>
    </div>
  </div>
);

const CelebrationBurst = ({ activeKey }) => {
  if (!activeKey) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[9500] overflow-hidden" aria-hidden="true">
      <style>{`
        @keyframes celebration-pop {
          0% { opacity: 0; transform: translate(-50%, -50%) scale(0.15); }
          12% { opacity: 1; }
          100% { opacity: 0; transform: translate(calc(-50% + var(--x)), calc(-50% + var(--y))) scale(1); }
        }
        .celebration-spark {
          animation: celebration-pop 950ms ease-out forwards;
          animation-delay: var(--delay);
          background: var(--color);
          left: var(--left);
          top: var(--top);
        }
      `}</style>
      {Array.from({ length: 32 }, (_, index) => {
        const angle = (index / 32) * Math.PI * 2;
        const distance = 88 + (index % 4) * 22;
        const left = 35 + ((index * 17) % 30);
        const top = 28 + ((index * 11) % 28);
        const colors = ['#f59e0b', '#22c55e', '#3b82f6', '#ec4899', '#a855f7'];
        return (
          <span
            key={`${activeKey}-${index}`}
            className="celebration-spark absolute h-2.5 w-2.5 rounded-full shadow-lg"
            style={{
              '--x': `${Math.cos(angle) * distance}px`,
              '--y': `${Math.sin(angle) * distance}px`,
              '--left': `${left}%`,
              '--top': `${top}%`,
              '--delay': `${(index % 8) * 35}ms`,
              '--color': colors[index % colors.length]
            }}
          />
        );
      })}
    </div>
  );
};

export default function BMGradeCalculator() {
  const { user, authLoading, signOut } = useAuth();
  const { needsOnboarding, onboardingLoading, completeOnboarding } = useOnboarding(user);
  const [staticPage, setStaticPage] = useState(() => getStaticPageFromHash(window.location.hash));

  // ============ Application state ============
  const [bmType, setBmType] = useState('TAL');
  const [currentSemester, setCurrentSemester] = useState(() => {
    // Restore semester from localStorage on mount
    try {
      const saved = localStorage.getItem('currentSemester');
      return saved ? parseInt(saved, 10) : 1;
    } catch {
      return 1;
    }
  });
  const [subjects, setSubjects] = useState({});
  const [semesterGrades, setSemesterGrades] = useState({});
  const [examSimulator, setExamSimulator] = useState({});
  const [finalExamGrades, setFinalExamGrades] = useState({});
  const [semesterPlans, setSemesterPlans] = useState({});
  const [subjectGoals, setSubjectGoals] = useState({});
  const [maturnoteGoal, setMaturnoteGoal] = useState(5.0);
  const [examGoals, setExamGoals] = useState({});
  const [mainTab, setMainTab] = useState('overview');
  const [bmTab, setBmTab] = useState('current');
  const [efzTab, setEfzTab] = useState('scan-sal');
  const [showSemesterPrompt, setShowSemesterPrompt] = useState(false);
  const [efzIsAnalyzing, setEfzIsAnalyzing] = useState(false);
  const [efzAnalysisResult, setEfzAnalysisResult] = useState(null);

  // Berufsschule (EFZ) state
  const [moduleCatalog, setModuleCatalog] = useState([]);
  const [moduleGrades, setModuleGrades] = useState({});
  const [modulePlans, setModulePlans] = useState({});
  const [moduleGoals, setModuleGoals] = useState({});
  const [uekGrades, setUekGrades] = useState([]);
  const [previousUekGrades, setPreviousUekGrades] = useState([]);
  const [uekPlans, setUekPlans] = useState([]);
  const [ipaGrade, setIpaGrade] = useState(null);
  const [finalGoal, setFinalGoal] = useState(5.0);
  const [finalGoalInput, setFinalGoalInput] = useState('5');
  const [celebrationKey, setCelebrationKey] = useState(null);
  const [uekGoal, setUekGoal] = useState(5.0);
  const [newModuleCode, setNewModuleCode] = useState('');
  const [newModuleName, setNewModuleName] = useState('');
  const [moduleFormError, setModuleFormError] = useState(false);

  // State for manual entry of old semester grades (BM)
  const [bmManualSubject, setBmManualSubject] = useState('');
  const [bmManualSemester, setBmManualSemester] = useState(1);
  const [bmManualGrade, setBmManualGrade] = useState('');

  // State for manual entry of old module averages (EFZ)
  const [efzManualModuleId, setEfzManualModuleId] = useState('');
  const [efzManualModuleAverage, setEfzManualModuleAverage] = useState('');
  const [efzManualModuleSemester, setEfzManualModuleSemester] = useState(1);
  const [efzManualUekAverage, setEfzManualUekAverage] = useState('');
  const [efzManualUekTheme, setEfzManualUekTheme] = useState('');
  const [signOutPending, setSignOutPending] = useState(false);
  const [showProfileSettings, setShowProfileSettings] = useState(false);

  // EFZ module editing

  const [editingModuleCode, setEditingModuleCode] = useState(null);
  const [editingModuleForm, setEditingModuleForm] = useState({ code: '', name: '' });

  useEffect(() => {
    const handleHashChange = () => {
      setStaticPage(getStaticPageFromHash(window.location.hash));
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // ============ Custom hooks ============
  const validSubjects = new Set(Object.keys(LEKTIONENTAFEL[bmType] || {}));

  // Database hook
  const database = useDatabase(user);
  const [dataLoaded, setDataLoaded] = useState(false);

  // Tutorial State
  const [runTour, setRunTour] = useState(false);
  const [, setIsTourCompleted] = useState(() => {
    // Restore tour completion status from localStorage on mount
    return localStorage.getItem('schulnetz_tour_completed') === 'true';
  });
  // const tourLaunchedThisSession = useRef(false); // Track if tour has been launched this session

  // DISABLED: Auto-launch of Joyride tour
  // useEffect(() => {
  //   console.log('🔄 Joyride check:', { dataLoaded, isTourCompleted, tourLaunched: tourLaunchedThisSession.current });
  //   if (dataLoaded && !tourLaunchedThisSession.current && !isTourCompleted) {
  //     console.log('🚀 Joyride decision: launching tour');
  //     tourLaunchedThisSession.current = true;
  //     setTimeout(() => {
  //       setRunTour(true);
  //     }, 1500);
  //   }
  // }, [dataLoaded, isTourCompleted]);

  // Ref to track if initial data load has been attempted
  const initialLoadAttempted = useRef(false);
  const salPasteContainerRef = useRef(null);

  const handleJoyrideCallback = async (data) => {
    const { action, status } = data;
    if (action === ACTIONS.CLOSE || [STATUS.FINISHED, STATUS.SKIPPED].includes(status)) {
      setRunTour(false);
      localStorage.setItem('schulnetz_tour_completed', 'true');
      setIsTourCompleted(true);
      if (user && database?.updateTourCompleted) {
         try {
           console.log('💾 Saving tour completed status to DB...');
           await database.updateTourCompleted(true);
           console.log('✅ Tour completed status saved to DB');
         } catch (e) {
           console.error("Failed to save tour status to DB:", e);
         }
      }
    }
  };


  useEffect(() => {
    if (!user) {
      setDataLoaded(false);
      initialLoadAttempted.current = false;
    }
  }, [user]);

  useEffect(() => {
    setFinalGoalInput(Number.isFinite(finalGoal) ? String(finalGoal) : '');
  }, [finalGoal]);

  useEffect(() => {
    if (!celebrationKey) return;
    const timer = window.setTimeout(() => setCelebrationKey(null), 1300);
    return () => window.clearTimeout(timer);
  }, [celebrationKey]);

  // Load data from database on login
  useEffect(() => {
    const loadFromDatabase = async () => {
      console.log('🔍 loadFromDatabase called', { user: !!user, dataLoaded, loading: database.loading, userId: database.userId, authLoading, attempted: initialLoadAttempted.current });
      if (authLoading || !user || !database.userId || dataLoaded || database.loading || initialLoadAttempted.current) return;

      // Mark attempt to avoid multiple concurrent loads
      initialLoadAttempted.current = true;

      try {
        // Fire every independent request at once: the total wait is now that of the
        // slowest request instead of the sum of ~30 sequential round-trips.
        const [
          userResult,
          gradesResult,
          semGradesResult,
          plansResult,
          goalsResult,
          examsResult,
          modulesResult,
          moduleGradesResult,
          ueksResult,
          ipasResult
        ] = await Promise.allSettled([
          database.syncUser(bmType),
          database.getUserGrades(),
          database.getUserSemesterGrades(),
          database.getUserSemesterPlans(),
          database.getUserSubjectGoals(),
          database.getUserExamGrades(),
          database.getUserEfzModules(),
          database.getAllEfzModuleGrades(),
          database.getEfzUekGrades(),
          database.getEfzIpa()
        ]);

        const valueOf = (result, label) => {
          if (result.status === 'fulfilled') return result.value;
          console.error(`❌ Failed to load ${label}:`, result.reason);
          return null;
        };

        const userData = valueOf(userResult, 'user preferences');
        if (userData) {
          setBmType(userData.bm_type || 'TAL');
          // For semester: use DB value, but fallback to current localStorage value
          setCurrentSemester(userData.current_semester || parseInt(localStorage.getItem('currentSemester') || '1', 10));
          setMaturnoteGoal(parseFloat(userData.maturanote_goal) || 5.0);
          setShowSemesterPrompt(Boolean(userData.needsSemesterSetup));
          // For tour: respect if completed in DB OR localStorage
          const tourCompletedInDb = userData.tour_completed || false;
          const tourCompletedInLocal = localStorage.getItem('schulnetz_tour_completed') === 'true';
          setIsTourCompleted(tourCompletedInDb || tourCompletedInLocal);
        }

        // Grades → subjects format
        const grades = valueOf(gradesResult, 'grades');
        if (grades && grades.length > 0) {
          const subjectsFromDb = {};
          grades.forEach(g => {
            if (!subjectsFromDb[g.subject_name]) {
              subjectsFromDb[g.subject_name] = [];
            }

            // Parse weight as number and format without unnecessary decimals
            const weight = parseFloat(g.weight);
            const displayWeight = Number.isInteger(weight) ? weight.toString() : weight.toFixed(2).replace(/\.?0+$/, '');

            subjectsFromDb[g.subject_name].push({
              id: g.id,
              grade: parseFloat(g.grade),
              weight: weight,
              displayWeight: displayWeight,
              date: g.date ? sqlDateToSwiss(g.date) : '',
              name: g.control_name,
              semester: g.semester_number ?? null
            });
          });
          setSubjects(subjectsFromDb);
        }

        // Semester grades
        const semGrades = valueOf(semGradesResult, 'semester grades');
        if (semGrades && semGrades.length > 0) {
          const semGradesFromDb = {};
          semGrades.forEach(g => {
            if (!semGradesFromDb[g.subject_name]) {
              semGradesFromDb[g.subject_name] = {};
            }
            const semesterKey = String(g.semester_number || g.semester || '');
            if (semesterKey) {
              semGradesFromDb[g.subject_name][semesterKey] = parseFloat(g.grade);
            }
          });
          setSemesterGrades(semGradesFromDb);
        }

        // Semester plans
        const plans = valueOf(plansResult, 'semester plans');
        if (plans && plans.length > 0) {
          const plansFromDb = {};
          plans.forEach(p => {
            if (!plansFromDb[p.subject_name]) {
              plansFromDb[p.subject_name] = [];
            }
            plansFromDb[p.subject_name].push({
              id: p.id,
              grade: parseFloat(p.planned_grade),
              weight: parseFloat(p.weight)
            });
          });
          setSemesterPlans(plansFromDb);
        }

        // Subject goals
        const goals = valueOf(goalsResult, 'subject goals');
        if (goals && goals.length > 0) {
          const goalsFromDb = {};
          goals.forEach(g => {
            goalsFromDb[g.subject_name] = parseFloat(g.target_grade);
          });
          setSubjectGoals(goalsFromDb);
        }

        // Exam simulator
        const exams = valueOf(examsResult, 'exam grades');
        const examsFromDb = {};
        const finalExamsFromDb = {};
        if (exams && exams.length > 0) {
          exams.forEach(e => {
            const simulatedGrade = parseTenthGrade(e.simulated_grade);
            const finalGrade = parseTenthGrade(e.final_grade);
            if (simulatedGrade !== null) {
              examsFromDb[e.subject_name] = simulatedGrade;
            }
            if (finalGrade !== null) {
              finalExamsFromDb[e.subject_name] = finalGrade;
            }
          });
        }
        setExamSimulator(examsFromDb);
        setFinalExamGrades(finalExamsFromDb);

        // EFZ / Berufsschule
        try {
          // All modules (semesters 1-8) in one request, ordered by semester then code.
          const allModules = (valueOf(modulesResult, 'EFZ modules') || [])
            .filter(m => m.semester >= 1 && m.semester <= 8)
            .sort((a, b) => a.semester - b.semester);
          console.log(`✅ Total modules loaded: ${allModules.length}`);

          if (allModules.length) {
            const catalog = allModules.map(m => ({
              code: m.module_code,
              name: m.name,
              efz_id: m.id,
              semester: m.semester
            }));
            setModuleCatalog(catalog);

            // All module grades in one request, grouped by module client-side.
            const allModuleGrades = valueOf(moduleGradesResult, 'EFZ module grades');
            const saved = storage.get('bm-calculator-data', {});
            let gradesByModule;

            if (allModuleGrades) {
              const gradesByModuleId = new Map();
              allModuleGrades.forEach(g => {
                if (!gradesByModuleId.has(g.module_id)) gradesByModuleId.set(g.module_id, []);
                gradesByModuleId.get(g.module_id).push(g);
              });

              gradesByModule = {};
              catalog.forEach(m => {
                gradesByModule[m.code] = (gradesByModuleId.get(m.efz_id) || []).map(g => ({
                  id: g.id,
                  grade: parseFloat(g.grade),
                  weight: parseFloat(g.weight || 1),
                  displayWeight: g.weight ? String(g.weight) : '1',
                  date: g.date ? sqlDateToSwiss(g.date) : '',
                  name: g.control_name || '',
                  semester: g.semester || m.semester || currentSemester,
                  source: g.source || 'manual'
                }));
              });

              // Save EFZ data to localStorage as backup (only when the load succeeded)
              try {
                storage.set('bm-calculator-data', {
                  ...saved,
                  moduleCatalog: catalog,
                  moduleGrades: gradesByModule
                });
              } catch (err) {
                console.warn('⚠️ Failed to save EFZ data to localStorage:', err.message || err);
              }
            } else {
              // Grades request failed: keep the last known grades instead of showing none
              gradesByModule = saved.moduleGrades || {};
            }
            setModuleGrades(gradesByModule);
          } else {
            console.log('ℹ️ No modules found in database, trying localStorage...');
            try {
              const saved = storage.get('bm-calculator-data', {});
              if (saved.moduleCatalog && saved.moduleCatalog.length > 0) {
                setModuleCatalog(saved.moduleCatalog);
                setModuleGrades(saved.moduleGrades || {});
                console.log('✅ EFZ data loaded from localStorage backup');
              }
            } catch (err) {
              console.warn('⚠️ Failed to load EFZ data from localStorage:', err.message || err);
            }
          }

          // üK grades
          const ueks = valueOf(ueksResult, 'üK grades');
          if (ueks && ueks.length) {
            setUekGrades(ueks.map(g => ({ id: g.id, grade: parseFloat(g.grade), weight: 1, displayWeight: '1', date: g.date ? sqlDateToSwiss(g.date) : '', name: g.name })));
            try {
              const existing = storage.get('bm-calculator-data', {});
              storage.set('bm-calculator-data', { ...existing, uekGrades: ueks });
            } catch (err) {
              console.warn('⚠️ Failed to save üK to localStorage:', err.message || err);
            }
          } else if (ueksResult.status === 'rejected') {
            const saved = storage.get('bm-calculator-data', {});
            if (saved.uekGrades && saved.uekGrades.length > 0) {
              setUekGrades(saved.uekGrades);
            }
          }

          // IPA
          const ipas = valueOf(ipasResult, 'IPA grades');
          if (ipas && ipas.length) {
            // take latest final if exists
            const final = ipas.find(i => i.is_final) || ipas[0];
            if (final) setIpaGrade(parseFloat(final.grade));
            try {
              const existing = storage.get('bm-calculator-data', {});
              storage.set('bm-calculator-data', { ...existing, ipaGrade: parseFloat(final?.grade) });
            } catch (err) {
              console.warn('⚠️ Failed to save IPA to localStorage:', err.message || err);
            }
          } else if (ipasResult.status === 'rejected') {
            const saved = storage.get('bm-calculator-data', {});
            if (Number.isFinite(saved.ipaGrade)) {
              setIpaGrade(saved.ipaGrade);
            }
          }
        } catch (err) {
          console.error('❌ EFZ load error:', err);
        }

        // Mark data as loaded AFTER all data (BM and EFZ) has been fully loaded
        setDataLoaded(true);
      } catch (err) {
        console.error('Error loading data from database:', err);
        // Fallback to localStorage
        setDataLoaded(true);
      }
    };

    loadFromDatabase();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, database.userId, dataLoaded, authLoading]);

  // Fallback: Load from localStorage if not logged in
  useLoadData({
    setSubjects,
    setSemesterGrades,
    setBmType,
    setCurrentSemester,
    setSemesterPlans,
    setSubjectGoals,
    setMaturnoteGoal,
    setModuleCatalog,
    setModuleGrades,
    setModulePlans,
    setModuleGoals,
    setUekGrades,
    setUekPlans,
    setIpaGrade,
    setFinalGoal,
    setUekGoal,
    setFinalExamGrades
  }, !authLoading && !user);

  // Auto-save to localStorage (backup)
  useSaveData({
    subjects,
    semesterGrades,
    bmType,
    currentSemester,
    semesterPlans,
    subjectGoals,
    maturnoteGoal,
    moduleCatalog,
    moduleGrades,
    modulePlans,
    moduleGoals,
    uekGrades,
    uekPlans,
    ipaGrade,
    finalGoal,
    uekGoal,
    finalExamGrades
  });

  const normalizeNumber = (value, fallback = null) => {
    if (value === null || value === undefined || value === '') return fallback;
    const cleaned = String(value).replace(',', '.');
    const parsed = parseFloat(cleaned);
    return Number.isFinite(parsed) ? parsed : fallback;
  };

  const normalizeSemesterValue = (value, fallback) => {
    const parsed = parseInt(value, 10);
    if (!Number.isFinite(parsed) || parsed < 1) return fallback;
    return parsed;
  };
  const clampGrade = (value) => {
    const n = normalizeNumber(value);
    if (n === null) return null;
    return Math.min(6, Math.max(1, n));
  };

  const clampHalfStepGoal = (value, min = 1, max = 6) => {
    const n = normalizeNumber(value);
    if (n === null) return null;
    return Math.min(max, Math.max(min, Math.round(n * 2) / 2));
  };

  const parseTenthGrade = (value, min = 1, max = 6) => {
    if (value === null || value === undefined || value === '') return null;
    const raw = String(value).trim().replace(',', '.');
    if (!/^\d(?:\.\d)?$/.test(raw)) return null;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed < min || parsed > max) return null;
    return Math.round(parsed * 10) / 10;
  };

  const roundToTenth = (value) => {
    if (!Number.isFinite(value)) return null;
    return Math.round((value + Number.EPSILON) * 10) / 10;
  };

  const triggerCelebration = (scope) => {
    setCelebrationKey(`${scope}-${Date.now()}`);
  };

  const clearIpaGrade = async () => {
    setIpaGrade(null);
    if (user && database.userId && database.clearEfzFinalIpa) {
      await database.clearEfzFinalIpa().catch(err => console.warn('Error clearing IPA in EFZ DB:', err.message || err));
    }
  };

  const clearEfzMessage = () => {
    setEfzAnalysisResult(prev => {
      if (!prev || !prev.message) return prev;
      const { message: _message, ...rest } = prev;
      return Object.keys(rest).length > 0 ? rest : null;
    });
  };

  // Auto-hide EFZ success message after 20s or when switching tabs
  useEffect(() => {
    clearEfzMessage();
  }, [efzTab, mainTab]);

  useEffect(() => {
    if (!efzAnalysisResult?.message) return;
    const t = window.setTimeout(() => clearEfzMessage(), 20000);
    return () => window.clearTimeout(t);
  }, [efzAnalysisResult?.message]);

  // Database persistence functions
  const addControlToDatabase = async (subject, grade, weight, date = null, name = null) => {
    console.log('💾 addControlToDatabase called', { user: !!user, userId: database.userId, subject, grade, weight, date, name });
    if (!user) {
      console.error('❌ Not authenticated - user is null');
      throw new Error('Not authenticated');
    }
    if (!database.userId) {
      console.error('❌ No userId - database.userId is', database.userId);
      throw new Error('No userId available');
    }

    try {
      const normalizedGrade = clampGrade(grade);
      const normalizedWeight = normalizeNumber(weight, 1) ?? 1;

      const sqlDate = date ? swissDateToSQL(date) : '';
      console.log('📅 Date conversion:', { input: date, output: sqlDate });

      if (normalizedGrade === null) {
        console.log('⚠️ Invalid grade, skipping DB save');
        throw new Error('Invalid grade value');
      }

      console.log('📤 About to call database.addGrade with:', { subject, normalizedGrade, normalizedWeight, currentSemester, name, sqlDate });
      const result = await database.addGrade(
        subject,
        normalizedGrade,
        normalizedWeight,
        currentSemester,
        name || null,
        sqlDate
      );
      console.log('✅ Grade saved to DB successfully:', result);
      return result;
    } catch (err) {
      console.error('❌ Error saving grade to database:', err);
      throw err;
    }
  };

  const saveBulletinToDatabase = async (subject, semester, grade) => {
    console.log('💾 saveBulletinToDatabase called', { user: !!user, userId: database.userId, subject, semester, grade });
    if (!user) {
      console.error('❌ Not authenticated - user is null');
      throw new Error('Not authenticated');
    }
    if (!database.userId) {
      console.error('❌ No userId - database.userId is', database.userId);
      throw new Error('No userId available');
    }

    try {
      console.log('📤 About to call database.setSemesterGrade with:', { subject, semester, grade });
      const result = await database.setSemesterGrade(subject, semester, grade);
      console.log('✅ Semester grade saved to DB successfully:', result);
      return result;
    } catch (err) {
      console.error('❌ Error saving bulletin grade to database:', err);
      throw err;
    }
  };

  // Zeugniss analysis
  const {
    isAnalyzing,
    analysisResult,
    handleFileUpload,
    resetAnalysis
  } = useBulletinAnalysis(
    subjects,
    setSubjects,
    semesterGrades,
    setSemesterGrades,
    validSubjects,
    currentSemester,
    addControlToDatabase,
    saveBulletinToDatabase,
    setPreviousUekGrades
  );

  // Handle previousUekGrades from bulletin scan
  useEffect(() => {
    if (analysisResult?.previousUekGrades && analysisResult.previousUekGrades.length > 0) {
      setPreviousUekGrades(analysisResult.previousUekGrades);
    }
  }, [analysisResult?.previousUekGrades]);

  // Calculations
  const calculations = useGradeCalculations(
    subjects,
    semesterGrades,
    semesterPlans,
    examSimulator,
    bmType,
    finalExamGrades
  );

  // Create apprenticeship calculations for current semester and previous semesters
  
  const isModuleInCurrentSemester = (code) => {
    const moduleEntry = moduleCatalog.find(m => m.code === code);
    if (!moduleEntry) return false;
    return normalizeSemesterValue(moduleEntry.semester, currentSemester) >= currentSemester;
  };

  // A module belongs to one semester. Show and calculate all grades attached to
  // current modules, even if older rows still carry a stale grade-level semester.
  const moduleGradesCurrentSemesterOnly = Object.fromEntries(
    Object.entries(moduleGrades).filter(([code]) => isModuleInCurrentSemester(code))
  );

  const apprenticeshipCalculations = useApprenticeshipCalculations(
    moduleGradesCurrentSemesterOnly,
    modulePlans,
    uekGrades,
    uekPlans,
    ipaGrade
  );

  // Create apprenticeship calculations for ALL semesters (for final grade calculations)
  const apprenticeshipCalculationsAllSemesters = useApprenticeshipCalculations(
    moduleGrades,
    modulePlans,
    uekGrades,
    uekPlans,
    ipaGrade
  );

  // Reset analysis when tab changes
  useEffect(() => {
    resetAnalysis();
  }, [bmTab, resetAnalysis]);

  // Global paste handler
  useEffect(() => {
    const handlePaste = (e) => {
      // Ignore if typing in input
      if (e.target.tagName === 'TEXTAREA' || (e.target.tagName === 'INPUT' && e.target.type !== 'file')) return;

      const items = e.clipboardData?.items;
      if (!items) return;

      for (let item of items) {
        if (item.type.startsWith('image/') || item.type === 'application/pdf') {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            const event = { target: { files: [file] } };
            
            if (mainTab === 'berufsschule') {
               if (efzTab === 'scan-sal') {
                 handleEfzSalUpload(event);
               } else if (efzTab === 'previous') {
                 handleEfzBulletinUpload(event);
               }
            } else if (mainTab === 'bm') {
               handleFileUpload(event, bmTab);
            }
            break;
          }
        }
      }
    };

    document.addEventListener('paste', handlePaste);
    return () => document.removeEventListener('paste', handlePaste);
  });

  const handleSemesterSelect = async (semester) => {
    setCurrentSemester(semester);
    storage.set('currentSemester', semester);
    if (user && database.userId) {
      try {
        await database.updateSemester(semester);
      } catch (err) {
        console.error('Error saving current semester:', err);
      }
    }
    setShowSemesterPrompt(false);
  };

  const handleSignOut = async () => {
    if (signOutPending) return;

    setSignOutPending(true);
    try {
      await signOut();
    } finally {
      setSignOutPending(false);
    }
  };

  const getFirstName = (profileUser) => {
    const fallbackName = profileUser?.user_metadata?.display_name
      || profileUser?.user_metadata?.full_name
      || profileUser?.email?.split('@')[0]
      || '';
    return fallbackName.trim().split(/\s+/)[0] || fallbackName.trim() || 'du';
  };

  const normalizeModuleCode = (rawSubject) => {
    const cleaned = String(rawSubject || '').trim();
    if (!cleaned) return '';
    const compact = cleaned.replace(/\s+/g, ' ').toUpperCase();
    const explicit = compact.match(/\bM\d{3}[A-Z]?\b/);
    if (explicit) return explicit[0];
    const generic = compact.match(/\b[A-Z]{1,4}\d{2,3}\b/);
    if (generic) return generic[0];
    return compact;
  };

  const extractModuleName = (rawSubject, explicitName = '') => {
    const provided = String(explicitName || '').trim();
    if (provided) return provided;

    const raw = String(rawSubject || '').trim();
    const withoutCode = raw
      .replace(/\b(?:module|modul)\s*/i, '')
      .replace(/\bM?\d{3}[A-Z]?\b/i, '')
      .replace(/^[-–—:|/\\\s]+|[-–—:|/\\\s]+$/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    return withoutCode && withoutCode !== raw ? withoutCode : '';
  };

  const addOrMergeModuleGrade = async (moduleCode, moduleName, grade, weight = 1, date = '', name = '', source = 'import', semester = null) => {
    const code = normalizeModuleCode(moduleCode);
    const normalizedGrade = clampGrade(grade);
    if (!code || normalizedGrade === null) return false;

    // Use provided semester or fall back to current semester
    const targetSemester = semester !== null ? semester : currentSemester;

    const normalizedDate = date ? formatSwissDate(date) : '';
    const parsedWeight = apprenticeshipCalculations.parseWeight(weight);
    const normalizedWeight = Number.isFinite(parsedWeight) ? parsedWeight : 1;
    const normalizedName = (name || '').trim();

    let moduleEntry = moduleCatalog.find(m => m.code === code);
    let efzId = moduleEntry?.efz_id || null;

    if (!moduleEntry) {
      if (user && database.userId && database.addEfzModule) {
        try {
          const created = await database.addEfzModule({ module_code: code, name: moduleName || '', semester: targetSemester });
          efzId = created?.id || null;
        } catch (err) {
          console.warn('Failed to create EFZ module from scan:', err.message || err);
        }
      }

      setModuleCatalog(prev => {
        if (prev.some(m => m.code === code)) return prev;
        return [...prev, { code, name: moduleName || '', efz_id: efzId, semester: targetSemester }];
      });
      setModuleGrades(prev => (prev[code] ? prev : { ...prev, [code]: [] }));
      setModulePlans(prev => (prev[code] ? prev : { ...prev, [code]: [] }));
      setModuleGoals(prev => (prev[code] ? prev : { ...prev, [code]: 5.0 }));
    } else if (!moduleEntry.name && moduleName) {
      if (user && database.userId && database.addEfzModule) {
        try {
          await database.addEfzModule({ module_code: code, name: moduleName, semester: moduleEntry.semester || targetSemester });
        } catch (err) {
          console.warn('Failed to update EFZ module name from scan:', err.message || err);
        }
      }

      setModuleCatalog(prev => prev.map(m => (
        m.code === code ? { ...m, name: moduleName } : m
      )));
    }

    const existingGrades = moduleGrades[code] || [];
    const isDuplicate = existingGrades.some(g => {
      const storedDate = g.date ? formatSwissDate(g.date) : '';
      const storedGradeDiff = Math.abs(parseFloat(g.grade) - normalizedGrade);
      const sameSemester = (g.semester || currentSemester) === targetSemester;
      const sameName = (g.name || '').trim() === normalizedName;
      const sameDate = storedDate === normalizedDate;

      // For "Zeugnis" imports, check if it's essentially the same record
      // Same source + same name + same semester = likely duplicate
      const isImportedAverage = (source === 'import' || source === 'import') && 
                                (g.source === 'import' || g.source === 'import');
      const isAverageName = (normalizedName || '').toLowerCase().includes('zeugnis') || 
                           (normalizedName || '').toLowerCase().includes('durchschnitt');
      const isStoredAverageName = (g.name || '').toLowerCase().includes('zeugnis') || 
                                 (g.name || '').toLowerCase().includes('durchschnitt');

      // Strong duplicate: Same type + name + semester + similar grade
      if (isImportedAverage && isAverageName && isStoredAverageName && sameSemester && sameName && storedGradeDiff < 0.5) {
        return true;
      }

      // Exact duplicate: All details match
      return storedGradeDiff < 0.0005 && sameDate && sameName && sameSemester;
    });

    if (isDuplicate) return false;

    const tempId = Date.now() + Math.random();
    const localGrade = {
      id: tempId,
      grade: normalizedGrade,
      weight: normalizedWeight,
      displayWeight: String(weight || normalizedWeight),
      date: normalizedDate,
      name: normalizedName,
      source,
      semester: targetSemester
    };

    setModuleGrades(prev => ({
      ...prev,
      [code]: [...(prev[code] || []), localGrade]
    }));

    if (user && database.userId && efzId && database.addEfzModuleGrade) {
      try {
        const created = await database.addEfzModuleGrade({
          module_id: efzId,
          grade: normalizedGrade,
          weight: normalizedWeight,
          date: normalizedDate ? swissDateToSQL(normalizedDate) : null,
          control_name: normalizedName || null,
          source,
          semester: targetSemester
        });
        if (created?.id) {
          setModuleGrades(prev => ({
            ...prev,
            [code]: (prev[code] || []).map(g => (g.id === tempId ? { ...g, id: created.id } : g))
          }));
        }
      } catch (err) {
        console.warn('Failed to save EFZ module grade from scan:', err.message || err);
      }
    }

    return true;
  };

  const handleEfzSalUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setEfzAnalysisResult({ error: 'Nur Bilder (JPG, PNG) sind fürs SAL-Scanne erlaubt.' });
      return;
    }

    try {
      setEfzIsAnalyzing(true);
      setEfzAnalysisResult(null);
      const result = await analyzeBulletin(file, 'EFZ_SAL');

      const controls = Array.isArray(result?.controls) ? result.controls : [];
      let addedModules = 0;
      let ignoredUek = 0;
      let duplicates = 0;
      let ungraded = 0;
      const conflicts = [];
      const checkers = {};
      const addedItems = [];

      for (const control of controls) {
        const rawSubject = String(control.subject || '').trim();
        if (!rawSubject) continue;
        const normalizedGrade = normalizeNumber(control.grade);
        if (normalizedGrade === null) {
          ungraded += 1; // Announced control, not graded yet
          continue;
        }

        if (/^ueK|^üK|\bueK\b|\büK\b/i.test(rawSubject)) {
          ignoredUek += 1;
          continue;
        }

        const moduleCode = normalizeModuleCode(rawSubject);
        const moduleName = extractModuleName(rawSubject, control.moduleName || control.module_name || control.module);
        const controlName = control.name || 'SAL';
        checkers[moduleCode] ??= createDuplicateChecker(moduleGrades[moduleCode]);
        const status = checkers[moduleCode]({ date: control.date, name: controlName, grade: normalizedGrade });
        if (status === 'duplicate') {
          duplicates += 1;
          continue;
        }
        if (status === 'conflict') {
          conflicts.push(`${moduleCode} – ${controlName} (${normalizedGrade})`);
          continue;
        }

        const extractedWeight = control.weight ?? control.gewichtung ?? control.weighting ?? control.importance ?? 1;
        const wasAdded = await addOrMergeModuleGrade(
          moduleCode,
          moduleName,
          normalizedGrade,
          extractedWeight,
          control.date,
          controlName,
          'import'
        );
        if (wasAdded) {
          addedModules += 1;
          addedItems.push(`${moduleCode}: ${normalizedGrade}`);
        }
      }

      setEfzAnalysisResult({
        message: `${addedModules} Modulnote(n) hinzugefügt${ignoredUek ? `, ${ignoredUek} üK-Eintrag/Einträge ignoriert` : ''}${duplicates ? `, ${duplicates} bereits vorhanden` : ''}${ungraded ? `, ${ungraded} noch ohne Note` : ''}.${conflicts.length ? ` Übersprungen, da bereits mit anderer Note gespeichert: ${conflicts.join('; ')}` : ''}`,
        details: addedItems
      });
    } catch (error) {
      console.error('EFZ SAL analysis error:', error);
      setEfzAnalysisResult({
        error: error.code === 'SCAN_UNAVAILABLE'
          ? 'Der Scan-Dienst ist vorübergehend nicht verfügbar. Bitte später erneut versuchen.'
          : 'Fehler bei der SAL-Analyse.'
      });
    } finally {
      setEfzIsAnalyzing(false);
      e.target.value = '';
    }
  };

  const handleEfzBulletinUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!(file.type.startsWith('image/') || file.type === 'application/pdf')) {
      setEfzAnalysisResult({ error: 'Formats acceptes: image (JPG, PNG) ou PDF.' });
      return;
    }

    try {
      setEfzIsAnalyzing(true);
      setEfzAnalysisResult(null);
      const result = await analyzeBulletin(file, 'EFZ_BULLETIN');
      const semesters = Array.isArray(result?.semesters)
        ? result.semesters
        : (result?.grades ? [{ semester: result.semester || currentSemester, grades: result.grades }] : []);

      let addedModules = 0;
      let addedUek = 0;
      const addedItems = [];
      for (const semesterData of semesters) {
        const semester = semesterData?.semester || currentSemester;
        const grades = semesterData?.grades || {};
        for (const [moduleRaw, grade] of Object.entries(grades)) {
          const normalizedGrade = clampGrade(grade);
          if (normalizedGrade === null) continue;

          // Check if this is a üK entry
          if (/^ueK|^üK|\bueK\b|\büK\b/i.test(moduleRaw)) {
            // Extract descriptive name from format like "ueK_Linux" or "üK_Database"
            const uekMatch = moduleRaw.match(/^ueK[_\s]+(.+)$|^üK[_\s]+(.+)$/i);
            const uekName = uekMatch ? (uekMatch[1] || uekMatch[2]) : '';
            const fullName = uekName ? `${uekName} (Zeugnis S${semester})` : `Zeugnis S${semester}`;
            
            addUekGrade(
              'ueK',
              normalizedGrade,
              1,
              '',
              fullName
            );
            addedUek += 1;
            addedItems.push(`üK S${semester}: ${normalizedGrade}`);
            continue;
          }

          // Otherwise treat as a module
          const moduleCode = normalizeModuleCode(moduleRaw);
          const moduleName = extractModuleName(moduleRaw);
          if (!moduleCode) continue;

          const wasAdded = await addOrMergeModuleGrade(
            moduleCode,
            moduleName,
            normalizedGrade,
            1,
            '',
            `Zeugnis S${semester}`,
            'import',
            semester
          );
          if (wasAdded) {
            addedModules += 1;
            addedItems.push(`${moduleCode} S${semester}: ${normalizedGrade}`);
          }
        }
      }

      const message = addedModules > 0 && addedUek > 0
        ? `${addedModules} Modul(e) und ${addedUek} üK-Note(n) aus alten Zeugnissen hinzugefügt.`
        : addedModules > 0
        ? `${addedModules} Modul(e) aus alten Zeugnissen hinzugefügt.`
        : addedUek > 0
        ? `${addedUek} üK-Note(n) aus alten Zeugnissen hinzugefügt.`
        : 'Keine neuen Daten hinzugefügt.';

      setEfzAnalysisResult({ message, details: addedItems });
    } catch (error) {
      console.error('EFZ bulletin analysis error:', error);
      setEfzAnalysisResult({
        error: error.code === 'SCAN_UNAVAILABLE'
          ? 'Der Scan-Dienst ist vorübergehend nicht verfügbar. Bitte später erneut versuchen.'
          : 'Fehler bei der Analyse des Berufsschul-Zeugnisses.'
      });
    } finally {
      setEfzIsAnalyzing(false);
      e.target.value = '';
    }
  };

  // Conditional rendering after all hooks
  if (authLoading || onboardingLoading) {
    return (
      <AuthBackdrop contentClassName="w-full max-w-sm">
        <LoadingState />
      </AuthBackdrop>
    );
  }
  if (!user) {
    return (
      <AuthBackdrop>
        <AuthPanel />
      </AuthBackdrop>
    );
  }

  // Display onboarding setup if necessary
  if (needsOnboarding) {
    return (
      <OnboardingSetup
        onComplete={async ({ currentSemester, bmType }) => {
          await completeOnboarding({ currentSemester, bmType });
          setBmType(bmType);
          setCurrentSemester(currentSemester);
        }}
      />
    );
  }

  // Display semester prompt if necessary
  if (showSemesterPrompt) {
    return <SemesterPrompt onSelectSemester={handleSemesterSelect} />;
  }

  // ============ Management functions ============
  const addGrade = async (subject, grade, weight, date = null, name = null) => {
    const normalizedGrade = normalizeNumber(grade);
    const normalizedWeight = normalizeNumber(weight, 1) ?? 1;
    const normalizedDate = date ? formatSwissDate(date) : '';
    const normalizedName = name ? name.trim() : null;

    if (normalizedGrade === null) {
      console.log('⚠️ Invalid grade, skipping save');
      return;
    }

    // Check for duplicates: same subject, grade, date, and name
    const existingGrades = subjects[subject] || [];
    const isDuplicate = existingGrades.some(g => {
      const storedDate = g.date ? formatSwissDate(g.date) : '';
      return (
        Math.abs(g.grade - normalizedGrade) < 0.01 &&
        storedDate === normalizedDate &&
        (g.name || '').trim() === (normalizedName || '')
      );
    });

    if (isDuplicate) {
      console.log('⚠️ Duplicate grade detected, skipping:', { subject, grade, date, name });
      return;
    }

    const newGrade = {
      id: Date.now(),
      grade: normalizedGrade,
      weight: normalizedWeight,
      displayWeight: normalizedWeight.toString(),
      date: normalizedDate,
      name: normalizedName,
      semester: currentSemester
    };

    setSubjects(prev => ({
      ...prev,
      [subject]: [...(prev[subject] || []), newGrade]
    }));

    // Save to database
    let created = null;
    try {
      created = await addControlToDatabase(subject, normalizedGrade, normalizedWeight, normalizedDate, normalizedName);
    } catch {
      return; // Already logged; the grade stays local
    }
    if (created?.id) {
      // Replace temporary id with DB id
      setSubjects(prev => ({
        ...prev,
        [subject]: (prev[subject] || []).map(g => (g.id === newGrade.id ? { ...g, id: created.id } : g))
      }));
    }
  };

  const removeGrade = async (subject, gradeId) => {
    setSubjects(prev => ({
      ...prev,
      [subject]: (prev[subject] || []).filter(g => g.id !== gradeId)
    }));

    // Remove from database
    if (user && database.userId) {
      try {
        await database.removeGrade(gradeId);
      } catch (err) {
        console.error('Error removing grade from database:', err);
      }
    }
  };

  const addPlannedControl = async (subject, grade, weight) => {
    const plan = {
      id: Date.now(),
      grade: parseFloat(grade),
      weight: parseFloat(weight)
    };
    setSemesterPlans(prev => ({
      ...prev,
      [subject]: [...(prev[subject] || []), plan]
    }));

    // Save to database
    if (user && database.userId) {
      try {
        const created = await database.addSemesterPlan(subject, currentSemester, grade, weight);
        if (created?.id) {
          setSemesterPlans(prev => ({
            ...prev,
            [subject]: (prev[subject] || []).map(p => (p.id === plan.id ? { ...p, id: created.id } : p))
          }));
        }
      } catch (err) {
        console.error('Error saving plan to database:', err);
      }
    }
  };

  const removePlannedControl = async (subject, id) => {
    setSemesterPlans(prev => ({
      ...prev,
      [subject]: (prev[subject] || []).filter(p => p.id !== id)
    }));

    // Remove from database
    if (user && database.userId) {
      try {
        await database.removeSemesterPlan(id);
      } catch (err) {
        console.error('Error removing plan from database:', err);
      }
    }
  };

  const addModule = async () => {
    const code = normalizeModuleCode(newModuleCode);
    const name = newModuleName.trim();
    if (!code || !name) {
      setModuleFormError(true);
      return;
    }
    setModuleFormError(false);

    // Persist to EFZ DB when possible
    let efzId = null;
    if (user && database.userId && database.addEfzModule) {
      try {
        const created = await database.addEfzModule({ module_code: code, name, semester: currentSemester });
        efzId = created?.id || null;
      } catch (err) {
        console.warn('Failed to create EFZ module in DB:', err.message || err);
      }
    }

    setModuleCatalog(prev => {
      if (prev.some(m => m.code === code)) return prev;
      return [{ code, name, efz_id: efzId, semester: currentSemester }, ...prev];
    });

    setModuleGrades(prev => (prev[code] ? prev : { ...prev, [code]: [] }));
    setModulePlans(prev => (prev[code] ? prev : { ...prev, [code]: [] }));
    setModuleGoals(prev => (prev[code] ? prev : { ...prev, [code]: 5.0 }));

    setNewModuleCode('');
    setNewModuleName('');
  };

  const saveModuleEdit = async () => {
    if (!editingModuleCode) return;
    const newCode = editingModuleForm.code.trim().toUpperCase();
    const newName = editingModuleForm.name.trim();
    if (!newCode) return;

    if (newCode !== editingModuleCode) {
      // Code changed - rename the module
      setModuleGrades(prev => {
        const oldData = prev[editingModuleCode];
        const newData = { ...prev };
        delete newData[editingModuleCode];
        if (oldData) newData[newCode] = oldData;
        return newData;
      });
      setModulePlans(prev => {
        const oldData = prev[editingModuleCode];
        const newData = { ...prev };
        delete newData[editingModuleCode];
        if (oldData) newData[newCode] = oldData;
        return newData;
      });
      setModuleGoals(prev => {
        const oldData = prev[editingModuleCode];
        const newData = { ...prev };
        delete newData[editingModuleCode];
        if (oldData) newData[newCode] = oldData;
        return newData;
      });
    }

    // Update module catalog
    setModuleCatalog(prev =>
      prev.map(m =>
        m.code === editingModuleCode
          ? { ...m, code: newCode, name: newName }
          : m
      )
    );

    setEditingModuleCode(null);
    setEditingModuleForm({ code: '', name: '' });
  };

  const addModuleGrade = async (moduleId, grade, weight, date = null, name = null, semester = null) => {
    const normalizedGrade = clampGrade(grade);
    const parsedWeight = apprenticeshipCalculations.parseWeight(weight);
    const normalizedWeight = Number.isFinite(parsedWeight) ? parsedWeight : 1;
    const normalizedDate = date ? formatSwissDate(date) : '';
    const normalizedName = name ? name.trim() : null;
    const targetSemester = semester !== null ? semester : currentSemester;

    if (normalizedGrade === null) return;

    const existingGrades = moduleGrades[moduleId] || [];
    const isDuplicate = existingGrades.some(g => {
      const storedDate = g.date ? formatSwissDate(g.date) : '';
      return (
        Math.abs(g.grade - normalizedGrade) < 0.0005 &&
        storedDate === normalizedDate &&
        (g.name || '').trim() === (normalizedName || '') &&
        (g.semester || currentSemester) === targetSemester
      );
    });

    if (isDuplicate) return;

    const displayWeight = typeof weight === 'string' && weight.trim() !== ''
      ? weight.trim()
      : normalizedWeight.toString();

    const newGrade = {
      id: Date.now(),
      grade: normalizedGrade,
      weight: normalizedWeight,
      displayWeight,
      date: normalizedDate,
      name: normalizedName,
      source: 'manual',
      semester: targetSemester
    };

    setModuleGrades(prev => ({
      ...prev,
      [moduleId]: [...(prev[moduleId] || []), newGrade]
    }));

    // Persist to EFZ DB if module has efz_id
    try {
      const moduleEntry = moduleCatalog.find(m => m.code === moduleId);
      const efzId = moduleEntry?.efz_id;
      if (user && database.userId && efzId && database.addEfzModuleGrade) {
        const sqlDate = date ? swissDateToSQL(date) : null;
        const created = await database.addEfzModuleGrade({ module_id: efzId, grade: normalizedGrade, weight: normalizedWeight, date: sqlDate, control_name: normalizedName, source: 'manual', semester: targetSemester });
        if (created && created.id) {
          // Replace temporary id with DB id
          setModuleGrades(prev => ({
            ...prev,
            [moduleId]: (prev[moduleId] || []).map(g => g.id === newGrade.id ? { ...g, id: created.id } : g)
          }));
        }
      }
    } catch (err) {
      console.warn('Error saving module grade to EFZ DB:', err.message || err);
    }
  };

  const removeModuleGrade = (moduleId, gradeId) => {
    setModuleGrades(prev => ({
      ...prev,
      [moduleId]: (prev[moduleId] || []).filter(g => g.id !== gradeId)
    }));

    // Attempt to remove from EFZ DB when possible
    try {
      const moduleEntry = moduleCatalog.find(m => m.code === moduleId);
      const efzId = moduleEntry?.efz_id;
      if (user && database.userId && efzId && database.removeEfzModuleGrade) {
        database.removeEfzModuleGrade(gradeId).catch(err => console.warn('Error removing module grade from EFZ DB:', err.message || err));
      }
    } catch (err) {
      console.warn('Error during EFZ module grade removal:', err.message || err);
    }
  };

  const addModulePlan = (moduleId, grade, weight) => {
    const parsedWeight = apprenticeshipCalculations.parseWeight(weight);
    if (!Number.isFinite(parsedWeight)) return;
    const normalizedGrade = clampGrade(grade);
    if (normalizedGrade === null) return;

    const plan = {
      id: Date.now(),
      grade: normalizedGrade,
      weight: parsedWeight
    };

    setModulePlans(prev => ({
      ...prev,
      [moduleId]: [...(prev[moduleId] || []), plan]
    }));
  };

  const removeModulePlan = (moduleId, id) => {
    setModulePlans(prev => ({
      ...prev,
      [moduleId]: (prev[moduleId] || []).filter(p => p.id !== id)
    }));
  };

  const addUekGrade = async (_subject, grade, _weight, date = null, name = null) => {
    const normalizedGrade = clampGrade(grade);
    const normalizedDate = date ? formatSwissDate(date) : '';
    const normalizedName = name ? name.trim() : null;

    if (normalizedGrade === null) return;

    const existingGrades = uekGrades || [];
    const isDuplicate = existingGrades.some(g => {
      const storedDate = g.date ? formatSwissDate(g.date) : '';
      return (
        Math.abs(g.grade - normalizedGrade) < 0.01 &&
        storedDate === normalizedDate &&
        (g.name || '').trim() === (normalizedName || '')
      );
    });

    if (isDuplicate) return;

    const newGrade = {
      id: Date.now() + Math.random(),
      grade: normalizedGrade,
      weight: 1,
      displayWeight: '1',
      date: normalizedDate,
      name: normalizedName,
      source: normalizedName?.startsWith('Zeugniss') || normalizedName === 'SAL' ? 'import' : 'manual'
    };

    setUekGrades(prev => ([...(prev || []), newGrade]));
    // Persist to EFZ DB
    try {
      if (user && database.userId && database.addEfzUekGrade) {
        const sqlDate = date ? swissDateToSQL(date) : null;
        const created = await database.addEfzUekGrade({ grade: normalizedGrade, name: normalizedName, date: sqlDate });
        if (created?.id) {
          setUekGrades(prev => (prev || []).map(g => (g.id === newGrade.id ? { ...g, id: created.id } : g)));
        }
      }
    } catch (err) {
      console.warn('Error saving ueK grade to EFZ DB:', err.message || err);
    }
  };

  const removeUekGrade = (_subject, gradeId) => {
    setUekGrades(prev => (prev || []).filter(g => g.id !== gradeId));
    if (user && database.userId && database.removeEfzUekGrade) {
      database.removeEfzUekGrade(gradeId).catch(err => console.warn('Error removing ueK grade from EFZ DB:', err.message || err));
    }
  };

  const getSubjectsForSemester = (semester) => {
    const allSubjects = [
      ...BM_SUBJECTS[bmType].grundlagen,
      ...BM_SUBJECTS[bmType].schwerpunkt,
      ...BM_SUBJECTS[bmType].erganzung,
      ...BM_SUBJECTS[bmType].interdisziplinar
    ];
    return allSubjects.filter(subject => {
      const semesters = LEKTIONENTAFEL[bmType][subject];
      return semesters && semesters.includes(semester);
    });
  };

  const calculateRequiredGradeWithPlans = (subject, targetAverage, assumedWeight = 1, calculationTarget = null) => {
    const baseGrades = subjects[subject] || [];
    const planned = (semesterPlans[subject] || []).map(p => ({
      grade: parseFloat(p.grade),
      weight: calculations.parseWeight(p.weight ?? 1)
    }));
    const all = [...baseGrades, ...planned]
      .map(g => ({
        grade: parseFloat(g.grade),
        weight: calculations.parseWeight(g.weight ?? 1)
      }))
      .filter(g => Number.isFinite(g.grade) && Number.isFinite(g.weight) && g.weight > 0);
    
    const parsedAssumedWeight = calculations.parseWeight(assumedWeight);
    if (!Number.isFinite(parsedAssumedWeight) || parsedAssumedWeight <= 0) return null;

    const currentTotalWeight = all.reduce((sum, g) => sum + g.weight, 0);
    const currentSum = all.reduce((sum, g) => sum + (g.grade * g.weight), 0);
    const target = Number.isFinite(calculationTarget) ? calculationTarget : targetAverage;
    const required = (target * (currentTotalWeight + parsedAssumedWeight) - currentSum) / parsedAssumedWeight;
    return Math.max(1.0, Math.min(6.0, Math.round(required * 100) / 100));
  };

  const calculateRequiredModuleGradeWithPlans = (moduleId, targetAverage, assumedWeight = 1, calculationTarget = null) => {
    const baseGrades = moduleGradesCurrentSemesterOnly[moduleId] || [];
    const planned = modulePlans[moduleId] || [];
    const all = [...baseGrades, ...planned]
      .map(g => ({
        grade: parseFloat(g.grade),
        weight: apprenticeshipCalculations.parseWeight(g.weight ?? 1)
      }))
      .filter(g => Number.isFinite(g.grade) && Number.isFinite(g.weight) && g.weight > 0);

    const parsedAssumedWeight = apprenticeshipCalculations.parseWeight(assumedWeight);
    if (!Number.isFinite(parsedAssumedWeight) || parsedAssumedWeight <= 0) return null;

    const currentTotalWeight = all.reduce((sum, g) => sum + g.weight, 0);
    const currentSum = all.reduce((sum, g) => sum + (g.grade * g.weight), 0);
    const target = Number.isFinite(calculationTarget) ? calculationTarget : targetAverage;
    const required = (target * (currentTotalWeight + parsedAssumedWeight) - currentSum) / parsedAssumedWeight;
    return Math.max(1.0, Math.min(6.0, Math.round(required * 100) / 100));
  };

  const addBmManualSemesterGrade = async (subject, semester, grade) => {
    const normalizedSubject = (subject || '').trim();
    const normalizedSemester = parseInt(semester, 10);
    const normalizedGrade = clampGrade(grade);

    if (!normalizedSubject || !Number.isFinite(normalizedSemester) || normalizedGrade === null) {
      return;
    }

    if (normalizedSemester < 1 || normalizedSemester > 8) {
      return;
    }

    setSemesterGrades(prev => ({
      ...prev,
      [normalizedSubject]: {
        ...(prev[normalizedSubject] || {}),
        [normalizedSemester]: normalizedGrade
      }
    }));

    // Persist to DB if user is logged in
    try {
      if (user && database.userId && database.setSemesterGrade) {
        await database.setSemesterGrade(normalizedSubject, normalizedSemester, normalizedGrade);
      }
    } catch (err) {
      console.warn('Error saving semester grade to DB:', err.message || err);
    }

    // Clear form
    setBmManualSubject('');
    setBmManualSemester(1);
    setBmManualGrade('');
  };

  const addEfzManualModuleAverage = async () => {
    const moduleId = normalizeModuleCode(efzManualModuleId);
    const normalizedAverage = clampGrade(efzManualModuleAverage);
    const targetSemester = efzManualModuleSemester;

    if (!moduleId || normalizedAverage === null) {
      return;
    }

    // Find or create the module
    let moduleEntry = moduleCatalog.find(m => m.code === moduleId);
    let efzId = moduleEntry?.efz_id || null;
    
    if (!moduleEntry) {
      if (user && database.userId && database.addEfzModule) {
        try {
          const created = await database.addEfzModule({ module_code: moduleId, name: '', semester: targetSemester });
          efzId = created?.id || null;
        } catch (err) {
          console.warn('Failed to create EFZ module:', err.message || err);
        }
      }

      setModuleCatalog(prev => {
        if (prev.some(m => m.code === moduleId)) return prev;
        return [...prev, { code: moduleId, name: '', efz_id: efzId, semester: targetSemester }];
      });
      setModuleGrades(prev => (prev[moduleId] ? prev : { ...prev, [moduleId]: [] }));
      setModulePlans(prev => (prev[moduleId] ? prev : { ...prev, [moduleId]: [] }));
      setModuleGoals(prev => (prev[moduleId] ? prev : { ...prev, [moduleId]: 5.0 }));
    } else if (!efzId && user && database.userId && database.addEfzModule) {
      try {
        const created = await database.addEfzModule({ module_code: moduleId, name: moduleEntry.name || '', semester: targetSemester });
        efzId = created?.id || null;
        setModuleCatalog(prev => prev.map(m => m.code === moduleId ? { ...m, efz_id: efzId } : m));
      } catch (err) {
        console.warn('Failed to create EFZ module in DB:', err.message || err);
      }
    }

    // Add as single "grade" with weight 1 (represents the average)
    const tempId = Date.now() + Math.random();
    const newGrade = {
      id: tempId,
      grade: normalizedAverage,
      weight: 1,
      displayWeight: '1',
      date: '',
      name: 'Zeugniss-Durchschnitt',
      source: 'import',
      semester: targetSemester
    };

    setModuleGrades(prev => ({
      ...prev,
      [moduleId]: [...(prev[moduleId] || []), newGrade]
    }));

    if (user && database.userId && efzId && database.addEfzModuleGrade) {
      try {
        const created = await database.addEfzModuleGrade({
          module_id: efzId,
          grade: normalizedAverage,
          weight: 1,
          date: null,
          control_name: 'Zeugniss-Durchschnitt',
          source: 'import',
          semester: targetSemester
        });
        if (created?.id) {
          setModuleGrades(prev => ({
            ...prev,
            [moduleId]: (prev[moduleId] || []).map(g => (g.id === tempId ? { ...g, id: created.id } : g))
          }));
        }
      } catch (err) {
        console.warn('Error saving manual module average to EFZ DB:', err.message || err);
      }
    }

    // Clear form
    setEfzManualModuleId('');
    setEfzManualModuleAverage('');
  };

  const addEfzManualUekAverage = async () => {
    const normalizedAverage = clampGrade(efzManualUekAverage);

    if (normalizedAverage === null) {
      return;
    }

    const themeName = efzManualUekTheme.trim() || 'Zeugniss-Durchschnitt';

    const newGrade = {
      id: Date.now(),
      grade: normalizedAverage,
      weight: 1,
      displayWeight: '1',
      date: '',
      name: themeName,
      source: 'import'
    };

    setUekGrades(prev => ([...(prev || []), newGrade]));

    if (user && database.userId && database.addEfzUekGrade) {
      try {
        const created = await database.addEfzUekGrade({ grade: normalizedAverage, name: themeName, date: null });
        if (created?.id) {
          setUekGrades(prev => (prev || []).map(g => (g.id === newGrade.id ? { ...g, id: created.id } : g)));
        }
      } catch (err) {
        console.warn('Error saving manual üK average to EFZ DB:', err.message || err);
      }
    }

    setEfzManualUekAverage('');
    setEfzManualUekTheme('');
  };

  const allSubjects = [
    ...BM_SUBJECTS[bmType].grundlagen,
    ...BM_SUBJECTS[bmType].schwerpunkt,
    ...BM_SUBJECTS[bmType].erganzung,
    ...BM_SUBJECTS[bmType].interdisziplinar
  ];
  const currentSemesterSubjects = getSubjectsForSemester(currentSemester);

  // Grades without a known semester (local-only) count for the current semester.
  const isCurrentSemesterGrade = (g) => g.semester === null || g.semester === undefined
    || Number(g.semester) === Number(currentSemester);

  const bmCurrentExactAverage = (() => {
    const averages = currentSemesterSubjects
      .map(subject => {
        const grades = (subjects[subject] || []).filter(isCurrentSemesterGrade);
        if (grades.length === 0) return null;
        const totalWeight = grades.reduce((sum, g) => sum + (parseFloat(g.weight) || 0), 0);
        if (totalWeight <= 0) return null;
        return grades.reduce((sum, g) => sum + ((parseFloat(g.grade) || 0) * (parseFloat(g.weight) || 0)), 0) / totalWeight;
      })
      .filter(value => Number.isFinite(value));
    if (averages.length === 0) return null;
    return averages.reduce((acc, value) => acc + value, 0) / averages.length;
  })();

  const bmCurrentAverage = roundToTenth(bmCurrentExactAverage);

  const formatAverage = (rounded, exact = null) => {
    if (!Number.isFinite(rounded)) return '-';
    return `${rounded.toFixed(1)}${Number.isFinite(exact) ? ` (${exact.toFixed(2)})` : ''}`;
  };

  const moduleMeta = new Map(moduleCatalog.map(module => [module.code, module]));
  const moduleIds = new Set([
    ...moduleCatalog.map(module => module.code),
    ...Object.keys(moduleGrades || {}),
    ...Object.keys(modulePlans || {})
  ]);
  const moduleListAll = Array.from(moduleIds)
    .map(code => ({
      code,
      name: moduleMeta.get(code)?.name || ''
    }))
    .sort((a, b) => a.code.localeCompare(b.code))
    .filter(module => {
      return moduleCatalog.some(m => m.code === module.code);
    });

  const isEfzPreviousOnly = (moduleCode) => {
    const moduleEntry = moduleCatalog.find(m => m.code === moduleCode);
    if (!moduleEntry) return false;
    const semesterValue = normalizeSemesterValue(moduleEntry.semester, currentSemester);
    return semesterValue < currentSemester;
  };

  const efzCurrentModules = moduleListAll.filter(m => !isEfzPreviousOnly(m.code));
  const efzPreviousModules = moduleListAll.filter(m => isEfzPreviousOnly(m.code));
  const removeModule = (code) => {
    if (!window.confirm(`Modul ${code} wirklich löschen?`)) return;
    const moduleEntry = moduleCatalog.find(m => m.code === code);
    const efzId = moduleEntry?.efz_id;
    // Remove in DB so it doesn't come back after reload
    if (user && database.userId && efzId && database.removeEfzModule) {
      database.removeEfzModule(efzId).catch(err => console.warn('Error removing EFZ module from DB:', err.message || err));
    }

    setModuleCatalog(prev => prev.filter(m => m.code !== code));
    setModuleGrades(prev => { const newData = { ...prev }; delete newData[code]; return newData; });
    setModulePlans(prev => { const newData = { ...prev }; delete newData[code]; return newData; });
    setModuleGoals(prev => { const newData = { ...prev }; delete newData[code]; return newData; });
  };

  const moveModuleToSemester = async (code, semester) => {
    const targetSemester = normalizeSemesterValue(semester, currentSemester);
    const moduleEntry = moduleCatalog.find(m => m.code === code);
    setModuleCatalog(prev => prev.map(m => (
      m.code === code ? { ...m, semester: targetSemester } : m
    )));
    setModuleGrades(prev => ({
      ...prev,
      [code]: (prev[code] || []).map(g => ({ ...g, semester: targetSemester }))
    }));
    if (user && database.userId && moduleEntry?.efz_id && database.updateEfzModule) {
      try {
        await database.updateEfzModule(moduleEntry.efz_id, { semester: targetSemester });
      } catch (err) {
        console.warn('Error moving EFZ module:', err.message || err);
      }
    }
  };

  // For final grade tab: use calculations including ALL semesters
  const modulesAverageAllSemesters = apprenticeshipCalculationsAllSemesters.getModulesAverage();
  const uekAverageAllSemesters = apprenticeshipCalculationsAllSemesters.getUekAverage();
  const schoolPartAllSemesters = apprenticeshipCalculationsAllSemesters.getSchoolPart();
  const finalGradeAllSemesters = apprenticeshipCalculationsAllSemesters.getFinalGrade();

  // Helper function to get module average for previous semesters (all grades)
  const getModuleAverageAllSemesters = (moduleCode) => {
    return apprenticeshipCalculationsAllSemesters.getModuleAverage(moduleCode);
  };

  const getRawModuleAverageAllSemesters = (moduleCode) => {
    return apprenticeshipCalculationsAllSemesters.getRawModuleAverage(moduleCode);
  };

  const efzRawOverviewAverage = (() => {
    const rawModulesAverage = apprenticeshipCalculationsAllSemesters.getRawModulesAverage();
    const uekAverage = apprenticeshipCalculationsAllSemesters.getUekAverage();
    if (!Number.isFinite(rawModulesAverage)) return null;
    if (!Number.isFinite(uekAverage)) return rawModulesAverage;
    return (rawModulesAverage * 0.8) + (uekAverage * 0.2);
  })();
  const efzOverviewAverage = roundToTenth(efzRawOverviewAverage);

  const userFirstName = getFirstName(user);

  // ============ Tour Configuration ============
  const tourSteps = [
    {
      target: 'body',
      content: 'Willkommen zu Schulnetz 2.0! Diese Führung zeigt dir alle wichtigen Funktionen der App. Lass dich leiten durch deine Noten und Simulationen!',
      placement: 'center',
      title: '🎓 Willkommen'
    },
    {
      target: '[data-tour="tab-overview"]',
      content: 'In der Übersicht siehst du deine aktuellen Noten im Überblick. Du kannst hier dein BM-Typ (TAL oder DL) festlegen und das aktuelle Semester angeben. Außerdem findest du hier deine Profil- und Sicherheitseinstellungen.',
      placement: 'bottom',
      title: '📊 Übersicht',
      skipScroll: true
    },
    {
      target: '[data-tour="tab-berufsschule"]',
      content: 'Jetzt schauen wir uns die Berufsschule an. Der Berufsschule-Tab (EFZ) hat 4 Unterabschnitte mit unterschiedlichen Funktionen.',
      placement: 'bottom',
      title: '👾 Berufsschule (EFZ)',
      skipScroll: true,
      before: () => {
        setMainTab('berufsschule');
        return new Promise(resolve => setTimeout(resolve, 300));
      }
    },
    {
      target: '[data-tour="efz-aktuell"]',
      content: 'Hier kannst du SAL-Screenshots hochladen oder manuell Noten deiner aktuellen Module eintragen.',
      placement: 'bottom',
      title: '📝 EFZ - Aktuell',
      skipScroll: true,
      before: () => {
        document.querySelector('[data-tour="efz-aktuell"]')?.click();
        return new Promise(resolve => setTimeout(resolve, 300));
      }
    },
    {
      target: '[data-tour="efz-simulation"]',
      content: 'Simulation: Berechne deine minimalen Notenziele für deine Module basierend auf deinen Objektiven.',
      placement: 'bottom',
      title: '🎯 EFZ - Simulation',
      skipScroll: true,
      before: () => {
        document.querySelector('[data-tour="efz-simulation"]')?.click();
        return new Promise(resolve => setTimeout(resolve, 300));
      }
    },
    {
      target: '[data-tour="efz-previous"]',
      content: 'Alte Zeugnisse: Verwalte deine historischen Module von früheren Semestern.',
      placement: 'bottom',
      title: '📚 EFZ - Alte Zeugnisse',
      skipScroll: true,
      before: () => {
        document.querySelector('[data-tour="efz-previous"]')?.click();
        return new Promise(resolve => setTimeout(resolve, 300));
      }
    },
    {
      target: '[data-tour="efz-final"]',
      content: 'Abschluss: Simuliere deine minimale IPA-Note am Ende deiner Ausbildung basierend auf deinen Zielen.',
      placement: 'bottom',
      title: '🏁 EFZ - Abschluss',
      skipScroll: true,
      before: () => {
        document.querySelector('[data-tour="efz-final"]')?.click();
        return new Promise(resolve => setTimeout(resolve, 300));
      }
    },
    {
      target: '[data-tour="tab-bm"]',
      content: 'Die Berufsmaturität (BM) hat 4 Unterabschnitte für die Verwaltung deiner BM-Noten. Klicke um zu beginnen!',
      placement: 'bottom',
      title: '📚 Berufsmaturität (BM)',
      skipScroll: true,
      before: () => {
        setMainTab('bm');
        return new Promise(resolve => setTimeout(resolve, 300));
      }
    },
    {
      target: '[data-tour="bm-current"]',
      content: 'Hier gibst du die Noten des laufenden Semesters ein.',
      placement: 'bottom',
      title: '📝 BM - Aktuell',
      skipScroll: true,
      before: () => {
        document.querySelector('[data-tour="bm-current"]')?.click();
        return new Promise(resolve => setTimeout(resolve, 300));
      }
    },
    {
      target: '[data-tour="bm-simulation"]',
      content: 'Semestersimulation: Berechne deine minimalen Notenziele für jedes Fach des aktuellen Semesters.',
      placement: 'bottom',
      title: '🎯 BM - Simulation',
      skipScroll: true,
      before: () => {
        document.querySelector('[data-tour="bm-simulation"]')?.click();
        return new Promise(resolve => setTimeout(resolve, 300));
      }
    },
    {
      target: '[data-tour="bm-previous"]',
      content: 'Alte Zeugnisse: Verwalte die Noten von früheren Semestern deiner Ausbildung.',
      placement: 'bottom',
      title: '📚 BM - Alte Zeugnisse',
      skipScroll: true,
      before: () => {
        document.querySelector('[data-tour="bm-previous"]')?.click();
        return new Promise(resolve => setTimeout(resolve, 300));
      }
    },
    {
      target: '[data-tour="bm-exam"]',
      content: 'Abschlussprüfungen: Analysiere deine Promotion und simuliere deine Abschlussnoten (Erfahrungsnote + Prüfungsnote).',
      placement: 'bottom',
      title: '🏁 BM - Abschlussprüfungen',
      skipScroll: true,
      before: () => {
        document.querySelector('[data-tour="bm-exam"]')?.click();
        return new Promise(resolve => setTimeout(resolve, 300));
      }
    },
    {
      target: 'button[title="Relancer le tutoriel"]',
      content: 'Dieser Help-Button startet die Führung jederzeit neu - perfekt, wenn du schnell eine Erklärung brauchst!',
      placement: 'top',
      title: '❓ Hilfe-Button'
    }
  ];

  // ============ Render ============
  if (staticPage === 'datenschutz') {
    return <DatenschutzPage />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#f8f9ff] via-white to-[#eef2ff] py-6 sm:py-10 px-3">
      <CelebrationBurst activeKey={celebrationKey} />
      <Joyride
        steps={tourSteps}
        run={runTour}
        continuous={true}
        showSkipButton={true}
        onCallback={handleJoyrideCallback}
        styles={{
          options: {
            primaryColor: '#4f46e5',
            textColor: '#1f2937',
            backgroundColor: '#ffffff',
            overlayColor: 'rgba(0, 0, 0, 0.5)',
          },
          tooltip: {
            borderRadius: 16,
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
            padding: '24px',
            fontSize: 14,
          },
          tooltipTitle: {
            fontSize: 18,
            fontWeight: 600,
            marginBottom: 8,
          },
          tooltipContainer: {
            borderRadius: 16,
          },
          buttonPrimary: {
            backgroundColor: '#4f46e5',
            borderRadius: 8,
            padding: '8px 16px',
            fontSize: 13,
            fontWeight: 500,
          },
          buttonBack: {
            borderRadius: 8,
            padding: '8px 16px',
            fontSize: 13,
            fontWeight: 500,
            color: '#6b7280',
          },
          buttonClose: {
            color: '#9ca3af',
          },
          buttonSkip: {
            color: '#9ca3af',
          },
          spotlight: {
            borderRadius: 12,
          },
        }}
      />
      <div className="max-w-7xl mx-auto px-2 sm:px-4">
        {/* Header */}
        <header className="bg-white rounded-2xl shadow-xl px-4 py-3 sm:px-6 sm:py-4 mb-4 border border-gray-100">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-indigo-900 flex items-center gap-3">
                Schulnetz 2.0
              </h1>
              {user && (
                <p className="mt-3 text-lg sm:text-xl font-semibold text-gray-800">
                  Hallo, {userFirstName}!
                </p>
              )}
            </div>
            <div className="flex flex-col items-end gap-3 flex-shrink-0">
              {user && (
                <div role="status" className="inline-flex items-center justify-center gap-2 text-sm text-gray-700 bg-gray-50 border border-gray-200 px-3 py-2 rounded-full font-medium">
                  <div aria-hidden="true" className={`w-2 h-2 rounded-full ${(database.userId && database.loading === false)
                    ? 'bg-green-500'
                    : 'bg-red-500'
                    }`}></div>
                  {(database.userId && database.loading === false)
                    ? 'Synchronisiert'
                    : 'Nicht synchronisiert'}
                </div>
              )}
              {user && (
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={signOutPending}
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  {signOutPending ? 'Abmelden …' : 'Abmelden'}
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Main pages */}
        <main className="bg-white rounded-2xl shadow-xl p-4 sm:p-6 border border-gray-100 overflow-visible">
          {/* Mobile: Main page dropdown */}
          <div className="sm:hidden mb-6">
            <select
              aria-label="Bereich wählen"
              value={mainTab}
              onChange={(e) => setMainTab(e.target.value)}
              className={`w-full p-3 pr-10 text-white rounded-xl font-medium text-center appearance-none cursor-pointer shadow-md ${mainTab === 'berufsschule' ? 'bg-amber-700' : mainTab === 'bm' ? 'bg-indigo-600' : 'bg-cyan-700'}`}
              style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='white'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center', backgroundSize: '20px' }}
            >
              <option value="overview" className="bg-white text-gray-800">Übersicht</option>
              <option value="berufsschule" className="bg-white text-gray-800">Berufsschule</option>
              <option value="bm" className="bg-white text-gray-800">BM</option>
            </select>
          </div>

          {/* Desktop: Main page buttons */}
          <nav aria-label="Bereiche" className="hidden sm:flex gap-2 mb-8 justify-center flex-wrap">
            <button
              type="button"
              onClick={() => setMainTab('overview')}
              aria-current={mainTab === 'overview' ? 'page' : undefined}
              className={`px-4 py-2.5 rounded-xl font-medium whitespace-nowrap transition-colors duration-150 flex items-center gap-2 border ${mainTab === 'overview'
                ? 'bg-cyan-700 border-cyan-700 text-white shadow-md'
                : 'bg-gray-50 text-gray-700 hover:bg-gray-100 border-gray-200'
                }`}
              data-tour="tab-overview"
            >
              <ChartNoAxesGantt className="w-4 h-4" aria-hidden="true" />
              Übersicht
            </button>

            <button
              type="button"
              onClick={() => setMainTab('berufsschule')}
              aria-current={mainTab === 'berufsschule' ? 'page' : undefined}
              className={`px-4 py-2.5 rounded-xl font-medium whitespace-nowrap transition-colors duration-150 flex items-center gap-2 border ${mainTab === 'berufsschule'
                ? 'bg-amber-700 border-amber-700 text-white shadow-md'
                : 'bg-gray-50 text-gray-700 hover:bg-gray-100 border-gray-200'
                }`}
              data-tour="tab-berufsschule"
            >
              <Binary className="w-4 h-4" aria-hidden="true" />
              Berufsschule
            </button>

            <button
              type="button"
              onClick={() => setMainTab('bm')}
              aria-current={mainTab === 'bm' ? 'page' : undefined}
              className={`px-4 py-2.5 rounded-xl font-medium whitespace-nowrap transition-colors duration-150 flex items-center gap-2 border ${mainTab === 'bm'
                ? 'bg-indigo-600 border-indigo-600 text-white shadow-md'
                : 'bg-gray-50 text-gray-700 hover:bg-gray-100 border-gray-200'
                }`}
              data-tour="tab-bm"
            >
              <NotebookPen className="w-4 h-4" aria-hidden="true" />
              BM
            </button>
          </nav>

          {/* Page 1: Overview */}
          {mainTab === 'overview' && (
            <div className="w-full">
              <h2 className="text-2xl font-bold text-gray-800 mb-4">Übersicht und Einstellungen</h2>
              <div className="grid lg:grid-cols-2 gap-6 mb-6">
                <div className="rounded-xl border border-indigo-100 bg-indigo-50 p-4">
                  <div className="text-sm text-indigo-800 mb-1">BM – Semesterschnitt S{currentSemester}</div>
                  <div className="text-3xl font-bold text-indigo-900">{formatAverage(bmCurrentAverage, bmCurrentExactAverage)}</div>
                </div>
                <div className="rounded-xl border border-amber-100 bg-amber-50 p-4">
                  <div className="text-sm text-amber-800 mb-1">Berufsschule – Gesamtschnitt</div>
                  <div className="text-3xl font-bold text-amber-900">{formatAverage(efzOverviewAverage, efzRawOverviewAverage)}</div>
                  {(!Number.isFinite(efzOverviewAverage)) && (
                    <div className="text-xs text-amber-800 mt-2">Noch keine Modulnoten erfasst</div>
                  )}
                </div>
              </div>

              <div className="grid lg:grid-cols-2 gap-4 mb-6">
                <div>
                  <label htmlFor="settings-bm-type" className="block text-sm font-medium text-gray-700 mb-2">BM-Typ</label>
                  <select
                    id="settings-bm-type"
                    value={bmType}
                    onChange={async (e) => {
                      const newBmType = e.target.value;
                      setBmType(newBmType);
                      if (user && database.userId) {
                        try {
                          await database.updateBmType(newBmType);
                          console.log('✅ BM type saved successfully');
                        } catch (err) {
                          console.error('❌ Failed to save BM type:', err);
                        }
                      }
                    }}
                    className="w-full p-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-gray-50 transition-all"
                  >
                    <option value="TAL">TAL – Technik, Architektur & Life Sciences</option>
                    <option value="DL">DL – Dienstleistungen</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="settings-semester" className="block text-sm font-medium text-gray-700 mb-2">Aktuelles Semester</label>
                  <select
                    id="settings-semester"
                    value={currentSemester}
                    onChange={async (e) => {
                      const newSemester = parseInt(e.target.value, 10);
                      if (!Number.isFinite(newSemester)) return;
                      setCurrentSemester(newSemester);
                      if (user && database.userId) {
                        try {
                          await database.updateSemester(newSemester);
                          console.log('✅ Semester saved successfully');
                        } catch (err) {
                          console.error('❌ Failed to save semester:', err);
                        }
                      }
                    }}
                    className="w-full p-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-gray-50 transition-all"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map(sem => (
                      <option key={sem} value={sem}>Semester {sem}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="my-6 border-t border-gray-200" />

              <div className="mb-4">
                <button
                  type="button"
                  onClick={() => setShowProfileSettings(!showProfileSettings)}
                  aria-expanded={showProfileSettings}
                  aria-controls="profile-settings"
                  className="flex items-center gap-2 text-lg font-semibold text-gray-900 hover:text-indigo-700 transition-colors rounded-md"
                >
                  <span>Profil und Sicherheit</span>
                  <ChevronDown className={`h-5 w-5 text-gray-500 transition-transform ${showProfileSettings ? 'rotate-180' : ''}`} aria-hidden="true" />
                </button>
                <p className="text-sm text-gray-600 mt-1">Name, E-Mail und Passwort verwalten.</p>
              </div>

              {showProfileSettings && (
                <div className="mt-4" id="profile-settings">
                  <AccountSettings user={user} />
                </div>
              )}
            </div>
          )}

          {/* Page 2: Berufsschule */}
          {mainTab === 'berufsschule' && (
            <div>
              <h2 className="text-2xl font-bold text-gray-800 mb-4">Berufsschule (EFZ)</h2>

              <div className="flex flex-wrap gap-2 mb-6" role="group" aria-label="Berufsschule-Ansicht">
                <button
                  type="button"
                  onClick={() => setEfzTab('scan-sal')}
                  aria-pressed={efzTab === 'scan-sal'}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${efzTab === 'scan-sal' ? 'bg-amber-700 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  data-tour="efz-aktuell"
                >
                  Aktuell
                </button>
                <button
                  type="button"
                  onClick={() => setEfzTab('simulation')}
                  aria-pressed={efzTab === 'simulation'}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${efzTab === 'simulation' ? 'bg-amber-700 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  data-tour="efz-simulation"
                >
                  Modulsimulation
                </button>
                <button
                  type="button"
                  onClick={() => setEfzTab('previous')}
                  aria-pressed={efzTab === 'previous'}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${efzTab === 'previous' ? 'bg-amber-700 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  data-tour="efz-previous"
                >
                  Alte Zeugnisse
                </button>
                <button
                  type="button"
                  onClick={() => setEfzTab('final')}
                  aria-pressed={efzTab === 'final'}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${efzTab === 'final' ? 'bg-amber-700 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  data-tour="efz-final"
                >
                  Abschluss
                </button>
              </div>

              {efzTab === 'scan-sal' && (
                <>
                  <section
                    ref={salPasteContainerRef}
                    aria-label="SAL scannen"
                    className="mb-6 w-full rounded-xl p-4 sm:p-6 border bg-blue-50/70 border-blue-200"
                  >
                    <div className="flex items-center justify-start gap-2 mb-4">
                      <Camera className="w-5 h-5 text-blue-600" aria-hidden="true" />
                      <h3 className="text-lg font-semibold text-gray-800">
                        SAL scannen
                      </h3>
                    </div>
                    <label className={`flex flex-col items-center justify-center w-full min-h-[8rem] px-4 py-5 border-2 border-dashed border-gray-300 rounded-lg bg-white/70 hover:bg-white hover:border-gray-400 focus-within:ring-2 focus-within:ring-indigo-500 focus-within:ring-offset-2 transition-colors ${efzIsAnalyzing ? 'cursor-wait opacity-60' : 'cursor-pointer'}`}>
                      <Upload className="w-8 h-8 text-gray-500 mb-2" aria-hidden="true" />
                      <div className="text-sm text-gray-600 text-center">
                        <span className="font-medium text-gray-800">SAL-Screenshot auswählen</span> (JPG, PNG)<br />
                        <span className="text-xs text-gray-600">oder mit Cmd+V / Ctrl+V einfügen</span>
                        <span className="mt-1 block text-xs text-orange-700">Nicht zu stark herauszoomen, sonst wird der Scan ungenau.</span>
                      </div>
                      <input
                        type="file"
                        className="sr-only"
                        accept="image/*"
                        onChange={handleEfzSalUpload}
                        disabled={efzIsAnalyzing}
                      />
                    </label>

                    <div role="status" aria-live="polite">
                    {efzIsAnalyzing && (
                      <div className="mt-4 flex items-center justify-center p-4 bg-blue-50 rounded-lg">
                        <div className="animate-spin rounded-full h-6 w-6 border-2 border-blue-200 border-t-blue-600 mr-3" aria-hidden="true"></div>
                        <span className="text-blue-700">Analyse läuft …</span>
                      </div>
                    )}
                    {efzAnalysisResult?.error && (
                      <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded text-red-700 text-sm">
                        {efzAnalysisResult.error}
                      </div>
                    )}
                    {efzAnalysisResult?.message && (
                      <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded text-sm overflow-hidden">
                        <div className="text-green-700 font-semibold mb-1">{efzAnalysisResult.message}</div>
                        {efzAnalysisResult.details && efzAnalysisResult.details.length > 0 && (
                          <ul className="list-disc list-inside text-green-600 ml-4 max-h-32 overflow-y-auto">
                            {efzAnalysisResult.details.map((detail, idx) => (
                              <li key={idx}>{detail}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                    </div>
                  </section>

                  <section className="mb-8 w-full" aria-labelledby="efz-modules-heading">
                    <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3 mb-4">
                      <div>
                        <h3 id="efz-modules-heading" className="text-lg font-semibold text-gray-800">Module S{currentSemester}</h3>
                        <p className="text-sm text-gray-600">Module hinzufügen und danach Noten erfassen.</p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {editingModuleCode ? (
                          <form
                            className="flex flex-wrap gap-2 w-full md:w-auto"
                            aria-label={`Modul ${editingModuleCode} umbenennen`}
                            onSubmit={(e) => { e.preventDefault(); saveModuleEdit(); }}
                            onKeyDown={(e) => {
                              if (e.key === 'Escape') {
                                setEditingModuleCode(null);
                                setEditingModuleForm({ code: '', name: '' });
                              }
                            }}
                          >
                            <input
                              type="text"
                              placeholder="Code"
                              aria-label="Modulcode"
                              autoFocus
                              value={editingModuleForm.code}
                              onChange={(e) => setEditingModuleForm({ ...editingModuleForm, code: e.target.value })}
                              className="w-24 p-2 border border-gray-300 rounded-md text-sm"
                            />
                            <input
                              type="text"
                              placeholder="Modulname"
                              aria-label="Modulname"
                              value={editingModuleForm.name}
                              onChange={(e) => setEditingModuleForm({ ...editingModuleForm, name: e.target.value })}
                              className="flex-1 min-w-[10rem] md:w-56 p-2 border border-gray-300 rounded-md text-sm"
                            />
                            <button
                              type="submit"
                              className="h-[38px] px-3 bg-green-700 text-white rounded-md text-sm hover:bg-green-800 inline-flex items-center gap-1"
                            >
                              <Check className="w-4 h-4" aria-hidden="true" />
                              Speichern
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingModuleCode(null);
                                setEditingModuleForm({ code: '', name: '' });
                              }}
                              className="h-[38px] px-3 bg-gray-100 text-gray-700 rounded-md text-sm hover:bg-gray-200 inline-flex items-center gap-1"
                            >
                              Abbrechen
                            </button>
                          </form>
                        ) : (
                          <form
                            className="flex flex-wrap gap-2 w-full md:w-auto"
                            aria-label="Modul hinzufügen"
                            onSubmit={(e) => { e.preventDefault(); addModule(); }}
                          >
                            <input
                              type="text"
                              placeholder="Code, z. B. M152"
                              aria-label="Modulcode"
                              aria-invalid={moduleFormError && !newModuleCode.trim()}
                              value={newModuleCode}
                              onChange={(e) => {
                                setNewModuleCode(e.target.value);
                                setModuleFormError(false);
                              }}
                              className={`w-28 p-2 border rounded-md text-sm ${moduleFormError && !newModuleCode.trim() ? 'border-red-500 bg-red-50' : 'border-gray-300'}`}
                            />
                            <input
                              type="text"
                              placeholder="Modulname"
                              aria-label="Modulname"
                              aria-invalid={moduleFormError && !newModuleName.trim()}
                              value={newModuleName}
                              onChange={(e) => {
                                setNewModuleName(e.target.value);
                                setModuleFormError(false);
                              }}
                              className={`flex-1 min-w-[9rem] md:w-56 p-2 border rounded-md text-sm ${moduleFormError && !newModuleName.trim() ? 'border-red-500 bg-red-50' : 'border-gray-300'}`}
                            />
                            <button
                              type="submit"
                              className="h-[38px] w-full sm:w-auto px-4 bg-amber-700 text-white text-sm font-medium rounded-md hover:bg-amber-800"
                            >
                              Modul hinzufügen
                            </button>
                            {moduleFormError && (
                              <p className="w-full text-sm text-red-700" role="alert">Bitte Code und Modulname eingeben.</p>
                            )}
                          </form>
                        )}
                      </div>
                    </div>

                    {efzCurrentModules.length === 0 ? (
                      <p className="text-sm text-gray-600 rounded-xl border border-dashed border-gray-300 p-4">Noch keine Module für S{currentSemester}. Füge oben dein erstes Modul hinzu oder scanne deine SAL-Noten.</p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {efzCurrentModules.map(module => {
                          const label = module.name ? `${module.code} - ${module.name}` : module.code;
                          return (
                            <div key={module.code}>
                              <GradeCard
                                subject={module.code}
                                title={label}
                                titleActions={
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => moveModuleToSemester(module.code, Math.max(1, currentSemester - 1))}
                                      className="h-8 px-2 bg-white border border-gray-200 hover:bg-gray-50 rounded-md text-gray-700 text-xs font-medium"
                                      title="In Alte Zeugnisse verschieben"
                                      aria-label={`${module.code} in Alte Zeugnisse verschieben`}
                                    >
                                      Zu Alt
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingModuleCode(module.code);
                                        setEditingModuleForm({ code: module.code, name: module.name });
                                      }}
                                      className="h-8 w-8 inline-flex items-center justify-center bg-white border border-gray-200 hover:bg-gray-50 rounded-md text-gray-700"
                                      title="Modul umbenennen"
                                      aria-label={`${module.code} umbenennen`}
                                    >
                                      <Edit className="w-4 h-4" aria-hidden="true" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => removeModule(module.code)}
                                      className="h-8 w-8 inline-flex items-center justify-center bg-white border border-red-200 hover:bg-red-50 rounded-md text-red-700"
                                      title="Modul löschen"
                                      aria-label={`${module.code} löschen`}
                                    >
                                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                                    </button>
                                  </>
                                }
                                grades={moduleGradesCurrentSemesterOnly[module.code] || []}
                                onAddGrade={addModuleGrade}
                                onRemoveGrade={removeModuleGrade}
                                semesterAverage={apprenticeshipCalculations.getModuleAverage(module.code)}
                                exactAverage={apprenticeshipCalculations.getRawModuleAverage(module.code)}
                                targetGrade={5.0}
                                requiredGrade={apprenticeshipCalculations.getRequiredModuleGrade(module.code, 5.0)}
                                gradeStep="0.001"
                                gradeDecimals={3}
                              />
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>

                  <section className="mb-6" aria-labelledby="efz-uek-heading">
                    <h3 id="efz-uek-heading" className="text-lg font-semibold text-gray-800 mb-3">Überbetriebliche Kurse (üK)</h3>
                    <GradeCard
                      subject="üK"
                      title="üK-Noten"
                      grades={uekGrades}
                      onAddGrade={(subject, grade, _weight, date, name) => addUekGrade(subject, grade, 1, date, name)}
                      onRemoveGrade={removeUekGrade}
                      semesterAverage={apprenticeshipCalculations.getUekAverage()}
                      exactAverage={apprenticeshipCalculations.getRawUekAverage()}
                      targetGrade={5.0}
                      requiredGrade={null}
                      fixedWeight={1}
                      hideWeightInput
                    />
                  </section>
                </>
              )}

              {efzTab === 'simulation' && (
                <>
                  {efzCurrentModules.length > 0 ? (
                    <div className="mb-6 w-full">
                      <h3 className="text-lg font-semibold text-gray-800 mb-3">Modulsimulation</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {efzCurrentModules.map(module => {
                          const moduleId = module.code;
                          const label = module.name ? `${module.code} - ${module.name}` : module.code;
                          const goal = moduleGoals[moduleId] || 5.0;

                          return (
                            <SemesterSimulatorCard
                              key={`${moduleId}-sim`}
                              subject={label}
                              currentGrades={moduleGradesCurrentSemesterOnly[moduleId] || []}
                              plannedControls={modulePlans[moduleId] || []}
                              onAddPlan={(grade, weight) => addModulePlan(moduleId, grade, weight)}
                              onRemovePlan={(id) => removeModulePlan(moduleId, id)}
                              currentAverage={apprenticeshipCalculations.getModuleAverage(moduleId)}
                              simulatedAverage={apprenticeshipCalculations.getSimulatedModuleAverage(moduleId)}
                              goalGrade={goal}
                              onGoalChange={(value) => {
                                const roundedGoal = clampHalfStepGoal(value);
                                if (roundedGoal !== null) {
                                  setModuleGoals({ ...moduleGoals, [moduleId]: roundedGoal });
                                }
                              }}
                              computeRequired={(assumedWeight, target) => calculateRequiredModuleGradeWithPlans(moduleId, goal, assumedWeight, target)}
                            />
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="w-full p-6 border border-dashed border-gray-300 rounded-xl text-center">
                      <p className="text-gray-800 mb-3">Noch keine Module für S{currentSemester} hinzugefügt.</p>
                      <button
                        type="button"
                        onClick={() => setEfzTab('scan-sal')}
                        className="px-4 py-2 bg-amber-700 text-white text-sm font-medium rounded-md hover:bg-amber-800"
                      >
                        Module unter «Aktuell» hinzufügen
                      </button>
                    </div>
                  )}
                </>
              )}

              {efzTab === 'previous' && (
                <>
                  <BulletinAnalysis
                    isAnalyzing={efzIsAnalyzing}
                    analysisResult={efzAnalysisResult}
                    onFileUpload={handleEfzBulletinUpload}
                    activeTab="previous"
                  />

                  {/* Manual entry for old module averages */}
                  <form
                    className="mb-6 w-full rounded-xl p-4 sm:p-6 border bg-green-50/70 border-green-200"
                    onSubmit={(e) => { e.preventDefault(); addEfzManualModuleAverage(); }}
                  >
                    <h3 className="text-lg font-semibold text-gray-800 mb-4">Alten Moduldurchschnitt hinzufügen</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                      <div>
                        <label htmlFor="efz-manual-module" className="block text-xs text-gray-700 mb-1">Modulcode</label>
                        <input
                          id="efz-manual-module"
                          type="text"
                          placeholder="z. B. M152"
                          value={efzManualModuleId}
                          onChange={(e) => setEfzManualModuleId(e.target.value)}
                          className="w-full p-2 border border-gray-300 rounded text-sm"
                        />
                      </div>
                      <div>
                        <label htmlFor="efz-manual-semester" className="block text-xs text-gray-700 mb-1">Semester</label>
                        <select
                          id="efz-manual-semester"
                          value={efzManualModuleSemester}
                          onChange={(e) => setEfzManualModuleSemester(parseInt(e.target.value, 10))}
                          className="w-full p-2 border border-gray-300 rounded text-sm"
                        >
                          {[1, 2, 3, 4, 5, 6, 7, 8].map(sem => (
                            <option key={sem} value={sem}>S{sem}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="efz-manual-average" className="block text-xs text-gray-700 mb-1">Durchschnitt</label>
                        <input
                          id="efz-manual-average"
                          inputMode="decimal"
                          type="number"
                          step="0.5"
                          min="1"
                          max="6"
                          placeholder="Note"
                          value={efzManualModuleAverage}
                          onChange={(e) => setEfzManualModuleAverage(e.target.value)}
                          className="w-full p-2 border border-gray-300 rounded text-sm"
                        />
                      </div>
                      <div className="flex items-end">
                        <button
                          type="submit"
                          className="w-full h-[38px] px-4 bg-green-700 text-white rounded-md hover:bg-green-800 text-sm font-medium"
                        >
                          Hinzufügen
                        </button>
                      </div>
                    </div>
                  </form>

                  <form
                    className="mb-6 rounded-xl p-4 sm:p-6 border bg-amber-50/70 border-amber-200"
                    onSubmit={(e) => { e.preventDefault(); addEfzManualUekAverage(); }}
                  >
                    <h3 className="text-lg font-semibold text-gray-800 mb-4">Alte üK-Note hinzufügen</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                      <div>
                        <label htmlFor="efz-manual-uek-theme" className="block text-xs text-gray-700 mb-1">Thema</label>
                        <input
                          id="efz-manual-uek-theme"
                          type="text"
                          placeholder="z.B. Linux, Datenbanken"
                          value={efzManualUekTheme}
                          onChange={(e) => setEfzManualUekTheme(e.target.value)}
                          className="w-full p-2 border border-gray-300 rounded text-sm"
                        />
                      </div>
                      <div>
                        <label htmlFor="efz-manual-uek-grade" className="block text-xs text-gray-700 mb-1">Note</label>
                        <input
                          id="efz-manual-uek-grade"
                          inputMode="decimal"
                          type="number"
                          step="0.5"
                          min="1"
                          max="6"
                          placeholder="Note"
                          value={efzManualUekAverage}
                          onChange={(e) => setEfzManualUekAverage(e.target.value)}
                          className="w-full p-2 border border-gray-300 rounded text-sm"
                        />
                      </div>
                      <div className="flex items-end">
                        <button
                          type="submit"
                          className="w-full h-[38px] px-4 bg-amber-700 text-white rounded-md hover:bg-amber-800 text-sm font-medium"
                        >
                          Hinzufügen
                        </button>
                      </div>
                    </div>
                  </form>

                  {efzPreviousModules.length > 0 && (
                    <section className="mb-8 w-full" aria-labelledby="efz-old-modules-heading">
                      <h3 id="efz-old-modules-heading" className="text-lg font-semibold text-gray-800 mb-3">Alte Module</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {efzPreviousModules.map(module => {
                          const label = module.name ? `${module.code} - ${module.name}` : module.code;
                          return (
                            <div key={`prev-${module.code}`}>
                              <GradeCard
                                subject={module.code}
                                title={label}
                                titleActions={
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => moveModuleToSemester(module.code, currentSemester)}
                                      className="h-8 px-2 bg-white border border-gray-200 hover:bg-gray-50 rounded-md text-gray-700 text-xs font-medium"
                                      title="In Aktuell verschieben"
                                      aria-label={`${module.code} ins aktuelle Semester verschieben`}
                                    >
                                      Zu Aktuell
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => removeModule(module.code)}
                                      className="h-8 w-8 inline-flex items-center justify-center bg-white border border-red-200 hover:bg-red-50 rounded-md text-red-700"
                                      title="Modul löschen"
                                      aria-label={`${module.code} löschen`}
                                    >
                                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                                    </button>
                                  </>
                                }
                                grades={moduleGrades[module.code] || []}
                                onAddGrade={addModuleGrade}
                                onRemoveGrade={removeModuleGrade}
                                semesterAverage={getModuleAverageAllSemesters(module.code)}
                                exactAverage={getRawModuleAverageAllSemesters(module.code)}
                                targetGrade={5.0}
                                requiredGrade={null}
                                gradeStep="0.01"
                                gradeDecimals={2}
                              />
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  )}

                  {previousUekGrades && previousUekGrades.length > 0 && (
                    <section className="mb-8 w-full">
                      <h3 className="text-lg font-semibold text-gray-800 mb-3">Alte Zeugnisse (vom Bulletin)</h3>
                      <div className="space-y-2">
                        {previousUekGrades.map((uek) => (
                          <div key={uek.id} className="flex justify-between items-center pl-3 pr-1 py-1.5 bg-amber-50/70 rounded-lg border border-amber-200">
                            <div className="flex-1">
                              <p className="font-semibold text-gray-800">{uek.code}: {uek.name}</p>
                              {uek.gradesPerSemester && (
                                <p className="text-xs text-gray-500">
                                  {Object.entries(uek.gradesPerSemester).map(([sem, grade]) => `S${sem}: ${grade}`).join(' | ')}
                                </p>
                              )}
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="text-lg font-bold text-amber-900">{uek.grade?.toFixed(1) || '-'}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  setPreviousUekGrades(prev => prev?.filter(g => g.id !== uek.id) || []);
                                }}
                                className="text-red-600 hover:text-red-800 hover:bg-red-50 h-9 w-9 inline-flex items-center justify-center rounded-md"
                                title="Diesen Eintrag löschen"
                                aria-label={`${uek.code} löschen`}
                              >
                                <Trash2 className="w-4 h-4" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}

                  {uekGrades && uekGrades.length > 0 && (
                    <section className="mb-6 w-full">
                      <h3 className="text-lg font-semibold text-gray-800 mb-3">Alte üK-Noten</h3>
                      <div className="space-y-2">
                        {uekGrades.map((uek) => (
                          <div key={uek.id} className="flex justify-between items-center pl-3 pr-1 py-1.5 bg-amber-50/70 rounded-lg border border-amber-200">
                            <div className="flex-1">
                              <p className="font-semibold text-gray-800">{uek.name}</p>
                              {uek.date && <p className="text-xs text-gray-600">{formatSwissDate(uek.date)}</p>}
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="text-lg font-bold text-amber-900">{uek.grade.toFixed(1)}</span>
                              <button
                                onClick={async () => {
                                  if (confirm(`Diese üK-Note (${uek.name} - ${uek.grade}) löschen?`)) {
                                    const newUekGrades = uekGrades.filter(g => g.id !== uek.id);
                                    setUekGrades(newUekGrades);
                                    if (user && database.userId && database.removeEfzUekGrade) {
                                      try {
                                        await database.removeEfzUekGrade(uek.id);
                                      } catch (err) {
                                        console.warn('Error removing üK grade from DB:', err.message || err);
                                      }
                                    }
                                  }
                                }}
                                className="text-red-600 hover:text-red-800 hover:bg-red-50 h-9 w-9 inline-flex items-center justify-center rounded-md"
                                title="Diese üK-Note löschen"
                                aria-label={`üK-Note ${uek.name || ''} ${uek.grade.toFixed(1)} löschen`}
                              >
                                <Trash2 className="w-4 h-4" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}
                </>
              )}

              {efzTab === 'final' && (
                <div className="mb-6 w-full">
                  <div className="mb-4 p-4 bg-amber-50/70 border border-amber-200 rounded-xl">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
                      <div className="bg-white rounded-lg p-3 text-center border border-amber-100">
                        <div className="text-xs text-amber-800 mb-1">Berufsschule-Durchschnitt</div>
                        <div className="text-2xl font-bold text-amber-900">{modulesAverageAllSemesters?.toFixed(1) || '-'}</div>
                      </div>
                      <div className="bg-white rounded-lg p-3 text-center border border-amber-100">
                        <div className="text-xs text-amber-800 mb-1">üK-Durchschnitt</div>
                        <div className="text-2xl font-bold text-amber-900">{uekAverageAllSemesters?.toFixed(1) || '-'}</div>
                      </div>
                      <div className="bg-white rounded-lg p-3 text-center border border-amber-100">
                        <div className="text-xs text-amber-800 mb-1">Schulteil</div>
                        <div className="text-2xl font-bold text-amber-900">{schoolPartAllSemesters?.toFixed(1) || '-'}</div>
                      </div>
                      <div className="bg-white rounded-lg p-3 text-center border border-amber-100">
                        <div className="text-xs text-amber-800 mb-1">Lehrabschlussnote</div>
                        <div className="text-2xl font-bold text-amber-900">{finalGradeAllSemesters?.toFixed(1) || '-'}</div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-800">IPA</h3>
                      <p className="text-xs text-gray-600">IPA-Note und Ziel für den Lehrabschluss.</p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <div>
                        <label htmlFor="efz-ipa" className="block text-xs text-gray-700 mb-1">IPA-Note</label>
                        <div className="flex items-center gap-2">
                          <input
                            id="efz-ipa"
                            inputMode="decimal"
                            type="number"
                            step="0.1"
                            min="1"
                            max="6"
                            value={ipaGrade ?? ''}
                            onChange={(e) => {
                              const value = parseFloat(e.target.value);
                              if (Number.isFinite(value)) {
                                setIpaGrade(value);
                              } else if (e.target.value === '') {
                                clearIpaGrade();
                              }
                            }}
                            onBlur={(e) => {
                              const value = parseFloat(e.target.value);
                              if (Number.isFinite(value)) {
                                const clamped = Math.min(6, Math.max(1, value));
                                setIpaGrade(clamped);
                                triggerCelebration('ipa');
                                if (user && database.userId && database.setEfzIpa) {
                                  database.setEfzIpa({ grade: clamped, is_final: true }).catch(err => console.warn('Error saving IPA to EFZ DB:', err.message || err));
                                }
                              }
                            }}
                            className="w-24 p-2 border border-gray-300 rounded text-sm"
                          />
                          {Number.isFinite(ipaGrade) && (
                            <button
                              type="button"
                              onClick={async () => {
                                await clearIpaGrade();
                              }}
                              className="h-[38px] w-[38px] inline-flex items-center justify-center rounded-md bg-white border border-red-200 text-red-700 hover:bg-red-50"
                              title="IPA-Note löschen"
                              aria-label="IPA-Note löschen"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>
                      {!Number.isFinite(ipaGrade) && (
                        <div>
                          <label htmlFor="efz-final-goal" className="block text-xs text-gray-700 mb-1">Ziel Lehrabschluss</label>
                          <input
                            id="efz-final-goal"
                            inputMode="decimal"
                            type="number"
                            step="0.1"
                            min="4"
                            max="6"
                            value={finalGoalInput}
                            onChange={(e) => {
                              const raw = e.target.value;
                              setFinalGoalInput(raw);
                              const value = parseFloat(raw.replace(',', '.'));
                              if (Number.isFinite(value)) {
                                setFinalGoal(Math.min(6, Math.max(4, value)));
                              }
                            }}
                            onBlur={(e) => {
                              if (e.target.value === '') return;
                              let value = parseFloat(e.target.value.replace(',', '.'));
                              if (Number.isFinite(value)) {
                                if (value < 4) value = 4;
                                if (value > 6) value = 6;
                                setFinalGoal(value);
                                setFinalGoalInput(String(value));
                              }
                            }}
                            className="w-24 p-2 border border-gray-300 rounded text-sm"
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  <div className={`mt-4 grid gap-4 ${Number.isFinite(ipaGrade) ? 'md:grid-cols-2' : 'md:grid-cols-3'}`}>
                    <div className="rounded-lg bg-gray-50 p-3 border border-gray-200">
                      <div className="text-xs text-gray-600">Schulteil</div>
                      <div className="text-xl font-bold text-gray-800">{schoolPartAllSemesters?.toFixed(1) || '-'}</div>
                    </div>
                    <div className="rounded-lg bg-gray-50 p-3 border border-gray-200">
                      <div className="text-xs text-gray-600">Lehrabschlussnote</div>
                      <div className="text-xl font-bold text-gray-800">{finalGradeAllSemesters?.toFixed(1) || '-'}</div>
                    </div>
                    {!Number.isFinite(ipaGrade) && (
                      <div className="rounded-lg bg-gray-50 p-3 border border-gray-200">
                        <div className="text-xs text-gray-600">Benötigte IPA-Note</div>
                        <div className="text-xl font-bold text-gray-800">
                          {apprenticeshipCalculationsAllSemesters.getRequiredIpaGrade(finalGoal)?.toFixed(2) || '-'}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Page 3: BM */}
          {mainTab === 'bm' && (
            <div>
              <h2 className="text-2xl font-bold text-gray-800 mb-4">Berufsmaturität (BM)</h2>
              <div className="flex flex-wrap gap-2 mb-6" role="group" aria-label="BM-Ansicht">
                <button
                  type="button"
                  onClick={() => setBmTab('current')}
                  aria-pressed={bmTab === 'current'}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${bmTab === 'current' ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  data-tour="bm-current"
                >
                  Aktuell
                </button>
                <button
                  type="button"
                  onClick={() => setBmTab('semester-sim')}
                  aria-pressed={bmTab === 'semester-sim'}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${bmTab === 'semester-sim' ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  data-tour="bm-simulation"
                >
                  Semestersimulation
                </button>
                <button
                  type="button"
                  onClick={() => setBmTab('previous')}
                  aria-pressed={bmTab === 'previous'}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${bmTab === 'previous' ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  data-tour="bm-previous"
                >
                  Alte Zeugnisse
                </button>
                <button
                  type="button"
                  onClick={() => setBmTab('exam')}
                  aria-pressed={bmTab === 'exam'}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${bmTab === 'exam' ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  data-tour="bm-exam"
                >
                  Abschlussprüfungen
                </button>
              </div>

              {/* Semester Simulator Tab */}
              {bmTab === 'semester-sim' && (
                <div>
                  <PromotionStatus
                    promotionStatus={calculations.getSimulatedPromotionStatus()}
                    title="Promotionsstatus BM1"
                  />

                  <h3 className="text-xl font-semibold text-gray-800 mb-4">Semestersimulation</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {currentSemesterSubjects.map(subject => {
                      const currentGrades = subjects[subject] || [];
                      const plannedControls = semesterPlans[subject] || [];
                      const goalGrade = subjectGoals[subject] || 5.0;

                      return (
                        <SemesterSimulatorCard
                          key={subject}
                          subject={subject}
                          currentGrades={currentGrades}
                          plannedControls={plannedControls}
                          onAddPlan={(grade, weight) => addPlannedControl(subject, grade, weight)}
                          onRemovePlan={(id) => removePlannedControl(subject, id)}
                          currentAverage={calculations.getSemesterAverage(subject)}
                          simulatedAverage={calculations.getSimulatedSemesterAverage(subject)}
                          goalGrade={goalGrade}
                          onGoalChange={(goal) => {
                            const roundedGoal = clampHalfStepGoal(goal);
                            if (roundedGoal !== null) {
                              setSubjectGoals({ ...subjectGoals, [subject]: roundedGoal });
                            }
                          }}
                          computeRequired={(assumedWeight, target) => calculateRequiredGradeWithPlans(subject, goalGrade, assumedWeight, target)}
                        />
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Current Semester Tab */}
              {bmTab === 'current' && (
                <>
                  <BulletinAnalysis
                    isAnalyzing={isAnalyzing}
                    analysisResult={analysisResult}
                    onFileUpload={handleFileUpload}
                    activeTab={bmTab}
                  />
                  <div>
                    <h3 className="text-xl font-semibold text-gray-800 mb-4">Aktuelles Semester (S{currentSemester})</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {currentSemesterSubjects.map(subject => {
                        // Use grades from local state (subjects) which contains the details
                        const subjectGrades = (subjects[subject] || []).filter(isCurrentSemesterGrade);
                        return (
                          <GradeCard
                            key={subject}
                            subject={subject}
                            grades={subjectGrades}
                            onAddGrade={addGrade}
                            onRemoveGrade={removeGrade}
                            semesterAverage={calculations.getSemesterAverage(subject)}
                            exactAverage={(() => {
                              const totalWeight = subjectGrades.reduce((sum, g) => sum + (parseFloat(g.weight) || 0), 0);
                              if (totalWeight <= 0) return null;
                              return subjectGrades.reduce((sum, g) => sum + ((parseFloat(g.grade) || 0) * (parseFloat(g.weight) || 0)), 0) / totalWeight;
                            })()}
                            targetGrade={5.0}
                            requiredGrade={calculations.getRequiredSemesterGrade(subject, 5.0)}
                          />
                        );
                      })}
                    </div>
                  </div>
                </>
              )}

              {/* Previous Bulletins Tab */}
              {bmTab === 'previous' && (
                <>
                  <BulletinAnalysis
                    isAnalyzing={isAnalyzing}
                    analysisResult={analysisResult}
                    onFileUpload={handleFileUpload}
                    activeTab={bmTab}
                  />

                  {/* Manual entry for old semester grades */}
                  <form
                    className="mb-6 rounded-xl p-4 sm:p-6 border bg-green-50/70 border-green-200"
                    onSubmit={(e) => { e.preventDefault(); addBmManualSemesterGrade(bmManualSubject, bmManualSemester, bmManualGrade); }}
                  >
                    <h3 className="text-lg font-semibold text-gray-800 mb-4">Alte Semesternote hinzufügen</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                      <div>
                        <label htmlFor="bm-manual-subject" className="block text-xs text-gray-700 mb-1">Fach</label>
                        <select
                          id="bm-manual-subject"
                          value={bmManualSubject}
                          onChange={(e) => setBmManualSubject(e.target.value)}
                          className="w-full p-2 border border-gray-300 rounded text-sm"
                        >
                          <option value="">Fach wählen</option>
                          {allSubjects.map(subject => (
                            <option key={subject} value={subject}>{subject}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="bm-manual-semester" className="block text-xs text-gray-700 mb-1">Semester</label>
                        <select
                          id="bm-manual-semester"
                          value={bmManualSemester}
                          onChange={(e) => setBmManualSemester(parseInt(e.target.value, 10))}
                          className="w-full p-2 border border-gray-300 rounded text-sm"
                        >
                          {[1, 2, 3, 4, 5, 6, 7, 8].map(sem => (
                            <option key={sem} value={sem}>S{sem}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="bm-manual-grade" className="block text-xs text-gray-700 mb-1">Note</label>
                        <input
                          id="bm-manual-grade"
                          inputMode="decimal"
                          type="number"
                          step="0.5"
                          min="1"
                          max="6"
                          placeholder="Note"
                          value={bmManualGrade}
                          onChange={(e) => setBmManualGrade(e.target.value)}
                          className="w-full p-2 border border-gray-300 rounded text-sm"
                        />
                      </div>
                      <div className="flex items-end">
                        <button
                          type="submit"
                          className="w-full h-[38px] px-4 bg-green-700 text-white rounded-md hover:bg-green-800 text-sm font-medium"
                        >
                          Hinzufügen
                        </button>
                      </div>
                    </div>
                  </form>

                  <div>
                    <h3 className="text-xl font-semibold text-gray-800 mb-4">Alte Zeugnisse</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {allSubjects.map(subject => {
                        const semGrades = semesterGrades[subject] || {};
                        const erfahrungsnote = calculations.getErfahrungsnote(subject);

                        return (
                          <div key={subject} className="min-w-0 border border-purple-200 rounded-xl p-4 bg-purple-50/70">
                            <h3 className="font-semibold text-gray-800 mb-2">{subject}</h3>

                            {Object.keys(semGrades).length > 0 ? (
                              <div className="space-y-1 mb-3">
                                {Object.entries(semGrades).map(([sem, grade]) => (
                                  <div key={sem} className="flex justify-between items-center text-sm">
                                    <div className="flex items-center gap-2">
                                      <span className="text-gray-600">S{sem}:</span>
                                      <span className="font-semibold">{grade.toFixed(1)}</span>
                                    </div>
                                    <button
                                      onClick={async () => {
                                        if (confirm(`S${sem}-Note für ${subject} löschen?`)) {
                                          const newGrades = { ...semesterGrades };
                                          if (newGrades[subject]) {
                                            const subjectSemesterGrades = { ...newGrades[subject] };
                                            delete subjectSemesterGrades[sem];
                                            if (Object.keys(subjectSemesterGrades).length === 0) {
                                              delete newGrades[subject];
                                            } else {
                                              newGrades[subject] = subjectSemesterGrades;
                                            }
                                            setSemesterGrades(newGrades);

                                            // Delete from database if user is logged in
                                            if (user && database.userId && database.removeSemesterGrade) {
                                              try {
                                                await database.removeSemesterGrade(subject, parseInt(sem, 10));
                                                console.log(`✅ Deleted S${sem} grade for ${subject}`);
                                              } catch (err) {
                                                console.warn('Error deleting semester grade from DB:', err.message || err);
                                              }
                                            } else {
                                              console.log(`✅ Deleted S${sem} grade for ${subject} (local only)`);
                                            }
                                          }
                                        }
                                      }}
                                      type="button"
                                      className="text-red-600 hover:text-red-800 hover:bg-red-50 h-8 w-8 inline-flex items-center justify-center rounded-md flex-shrink-0"
                                      title="Diese Semesternote löschen"
                                      aria-label={`S${sem}-Note ${subject} löschen`}
                                    >
                                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="text-gray-600 text-sm mb-3">Noch keine Semesternote</p>
                            )}

                            {erfahrungsnote && (
                              <div className="border-t border-purple-200 pt-2">
                                <div className="flex justify-between items-center">
                                  <span className="text-sm font-semibold text-gray-700">Erfahrungsnote:</span>
                                  <span className="text-lg font-bold text-purple-800">{erfahrungsnote.toFixed(1)}</span>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}

              {/* Exam Tab */}
              {bmTab === 'exam' && (
                <div>
                  <h3 className="text-xl font-semibold text-gray-800 mb-4">Abschlussprüfungen</h3>

                  <div className="mb-6 p-4 sm:p-6 bg-indigo-50/70 border border-indigo-200 rounded-xl">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-4">
                      <div>
                        <h3 className="font-semibold text-blue-900 mb-1">Gesamtdurchschnitt (Maturnote)</h3>
                        <p className="text-xs text-gray-600">Gewichtete Durchschnitte aller Prüfungsfächer. Du kannst auch ein spezifisches Ziel pro Fach definieren.</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <label htmlFor="bm-maturnote-goal" className="text-xs text-gray-700">Standard-Ziel</label>
                        <input
                          id="bm-maturnote-goal"
                          inputMode="decimal"
                          type="number"
                          step="0.1"
                          min="4"
                          max="6"
                          value={maturnoteGoal}
                          onChange={async (e) => {
                            if (e.target.value === '') return;
                            const newGoal = parseTenthGrade(e.target.value, 4, 6);
                            if (newGoal === null) return;
                            setMaturnoteGoal(newGoal);
                            try {
                              if (
                                user &&
                                database &&
                                database.userId &&
                                typeof database.updateMaturanoteGoal === 'function'
                              ) {
                                await database.updateMaturanoteGoal(newGoal);
                              } else {
                                // No backend or function, just skip DB update
                                console.log('Maturnote goal update skipped: no user, userId, or updateMaturanoteGoal function.');
                              }
                            } catch (err) {
                              // Catch any error, including ReferenceError if updateMaturanoteGoal is not defined
                              console.error('Maturnote goal update failed (but UI will not crash):', err);
                            }
                          }}
                          className="w-16 p-1.5 border border-indigo-300 rounded-md text-sm font-bold text-center bg-white"
                        />
                      </div>
                    </div>
                    <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                      {(() => {
                        const certStatus = calculations.getFinalCertificationStatus();
                        const hasAverage = certStatus.average !== null;
                        
                        return (
                          <>
                            <div>
                              <div className="text-sm text-gray-600 mb-1">Aktueller Durchschnitt</div>
                              <div className={`text-4xl font-bold ${hasAverage && certStatus.average < 4.0
                                ? 'text-red-700'
                                : 'text-blue-700'
                                }`}>
                                {hasAverage ? certStatus.average.toFixed(1) : '-'}
                              </div>
                            </div>

                            {hasAverage && (
                              <div className="flex-1 w-full bg-white p-4 rounded-lg border border-indigo-100">
                                <div className="text-sm font-semibold mb-2 text-gray-800">
                                  Bestehensnormen (BM)
                                  {!certStatus.hasAllNotes && <span className="text-xs font-normal text-gray-600 ml-2">(vorläufig – nicht alle Noten vorhanden)</span>}
                                </div>
                                <div className="space-y-1 text-sm">
                                  <div className="flex items-center justify-between">
                                    <span className="text-gray-600">Gesamtnote ≥ 4.0:</span>
                                    <span className={`font-medium ${certStatus.conditions.averageOk ? 'text-green-700' : 'text-red-700'}`}>
                                      {certStatus.average.toFixed(1)} {certStatus.conditions.averageOk ? <CheckCircle className="inline w-4 h-4 ml-1 align-[-3px]" aria-label="erfüllt" /> : <XCircle className="inline w-4 h-4 ml-1 align-[-3px]" aria-label="nicht erfüllt" />}
                                    </span>
                                  </div>
                                  <div className="flex items-center justify-between">
                                    <span className="text-gray-600">Max. 2 ungenügende Noten:</span>
                                    <span className={`font-medium ${certStatus.conditions.insufficientOk ? 'text-green-700' : 'text-red-700'}`}>
                                      {certStatus.insufficientCount} {certStatus.conditions.insufficientOk ? <CheckCircle className="inline w-4 h-4 ml-1 align-[-3px]" aria-label="erfüllt" /> : <XCircle className="inline w-4 h-4 ml-1 align-[-3px]" aria-label="nicht erfüllt" />}
                                    </span>
                                  </div>
                                  <div className="flex items-center justify-between">
                                    <span className="text-gray-600">Notenabweichung ≤ 2.0:</span>
                                    <span className={`font-medium ${certStatus.conditions.deficitOk ? 'text-green-700' : 'text-red-700'}`}>
                                      {certStatus.deficit.toFixed(1)} {certStatus.conditions.deficitOk ? <CheckCircle className="inline w-4 h-4 ml-1 align-[-3px]" aria-label="erfüllt" /> : <XCircle className="inline w-4 h-4 ml-1 align-[-3px]" aria-label="nicht erfüllt" />}
                                    </span>
                                  </div>
                                </div>
                                <div className={`mt-3 p-2 flex items-center justify-center gap-2 font-bold rounded-md ${certStatus.isPassed ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                  {certStatus.isPassed ? <PartyPopper className="w-4 h-4" aria-hidden="true" /> : <AlertTriangle className="w-4 h-4" aria-hidden="true" />}
                                  {certStatus.isPassed ? 'Diplom bestanden' : 'Diplom nicht bestanden'}
                                </div>
                              </div>
                            )}
                          </>
                        );
                      })()}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[
                      ...BM_SUBJECTS[bmType].grundlagen,
                      ...(BM_SUBJECTS[bmType].schwerpunkt || []),
                      ...(BM_SUBJECTS[bmType].erganzung || []),
                      ...(BM_SUBJECTS[bmType].interdisziplinar || [])
                    ].map(subject => {
                      const erfahrungsnote = calculations.getErfahrungsnote(subject);
                      const simulatedExamGrade = examSimulator[subject];
                      const definitiveExamGrade = finalExamGrades[subject];
                      const hasDefinitiveExamGrade = Number.isFinite(parseFloat(definitiveExamGrade));
                      const maturnote = calculations.getExamAverage(subject);
                      const subjectGoal = examGoals[subject] || maturnoteGoal;
                      const requiredExam = calculations.getRequiredExamGrade(subject, subjectGoal);
                      const isExamSubject = EXAM_SUBJECTS[bmType].includes(subject);
                      const isInterdisciplinary = BM_SUBJECTS[bmType].interdisziplinar.includes(subject);
                      const hasFinalInput = isExamSubject || isInterdisciplinary;
                      const showExamPlanning = hasFinalInput && !hasDefinitiveExamGrade;
                      const simulatedLabel = isInterdisciplinary ? 'Simulierte IDPA-Projektnote' : 'Simulierte Abschlussprüfungsnote';
                      const definitiveLabel = isInterdisciplinary ? 'Definitive IDPA-Projektnote' : 'Definitive Abschlussprüfungsnote';
                      const subjectSlug = subject.replace(/[^a-zA-Z0-9]+/g, '-');

                      return (
                        <div key={subject} className="min-w-0 border border-green-200 rounded-xl p-4 bg-green-50/70">
                          <h3 className="font-semibold text-gray-800 mb-3">{subject}</h3>

                          <div className="grid grid-cols-2 gap-2 text-sm mb-3">
                            <div>
                              <span className="text-gray-600">Erfahrungsnote:</span>
                              <div className="font-bold text-lg">{erfahrungsnote?.toFixed(1) || '-'}</div>
                            </div>
                            {showExamPlanning && (
                              <div>
                                <span className="text-gray-600">Benötigte Note:</span>
                                <div className={`font-bold text-lg ${
                                  requiredExam && requiredExam > 6
                                    ? 'text-red-600'
                                    : 'text-blue-600'
                                }`}>
                                  {requiredExam?.toFixed(1) || '-'}
                                </div>
                              </div>
                            )}
                          </div>

                          {showExamPlanning && requiredExam && requiredExam > 6 && (
                            <div className="mb-3 p-2 bg-red-100 rounded-md text-xs text-red-800 flex items-center gap-1.5" role="status">
                              <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
                              Ziel nicht erreichbar
                            </div>
                          )}

                          {showExamPlanning && (
                            <div className="mb-3 flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <label htmlFor={`exam-goal-${subjectSlug}`} className="text-xs text-gray-700">Ziel</label>
                                <input
                                  id={`exam-goal-${subjectSlug}`}
                                  inputMode="decimal"
                                  type="number"
                                  step="0.1"
                                  min="1"
                                  max="6"
                                  value={subjectGoal}
                                  onChange={(e) => {
                                    const value = parseTenthGrade(e.target.value);
                                    if (value !== null) {
                                      setExamGoals({ ...examGoals, [subject]: value });
                                    } else if (e.target.value === '') {
                                      setExamGoals(prev => {
                                        const updated = { ...prev };
                                        delete updated[subject];
                                        return updated;
                                      });
                                    }
                                  }}
                                  onFocus={(e) => e.target.select()}
                                  onBlur={() => {
                                    // Persist change to DB if needed
                                    if (user && database.userId && database.setUserPreferences) {
                                      database.setUserPreferences({ exam_goals: examGoals }).catch(err =>
                                        console.warn('Error saving exam goal:', err.message || err)
                                      );
                                    }
                                  }}
                                  className="w-16 p-1.5 border border-gray-300 rounded-md text-sm font-semibold text-center bg-white"
                                />
                              </div>
                            </div>
                          )}

                          {hasFinalInput && (
                            <div>
                              <div className="grid gap-3 sm:grid-cols-2 mb-3">
                                <div>
                                  <label htmlFor={`exam-sim-${subjectSlug}`} className="block text-xs text-gray-700 mb-1">{simulatedLabel}</label>
                                  <input
                                    id={`exam-sim-${subjectSlug}`}
                                    inputMode="decimal"
                                    type="number"
                                    step="0.1"
                                    min="1"
                                    max="6"
                                    value={simulatedExamGrade || ''}
                                    disabled={hasDefinitiveExamGrade}
                                    onChange={(e) => {
                                      const value = parseTenthGrade(e.target.value);
                                      if (value !== null) {
                                        setExamSimulator({ ...examSimulator, [subject]: value });
                                      } else if (e.target.value === '') {
                                        setExamSimulator({ ...examSimulator, [subject]: '' });
                                      }
                                    }}
                                    onBlur={async (e) => {
                                      const value = parseTenthGrade(e.target.value);
                                      if (value !== null) {
                                        setExamSimulator({ ...examSimulator, [subject]: value });
                                        if (user && database.userId && database.setExamGrade) {
                                          await database.setExamGrade(subject, value).catch(err => console.warn('Error saving simulated exam grade:', err.message || err));
                                        }
                                      }
                                    }}
                                    className={`w-full p-2 border rounded-md ${
                                      definitiveExamGrade
                                        ? 'bg-gray-100 border-gray-200 text-gray-500 cursor-not-allowed'
                                        : 'border-gray-300 bg-white'
                                    }`}
                                  />
                                </div>
                                <div>
                                  <label htmlFor={`exam-final-${subjectSlug}`} className="block text-xs text-gray-700 mb-1">{definitiveLabel}</label>
                                  <input
                                    id={`exam-final-${subjectSlug}`}
                                    inputMode="decimal"
                                    type="number"
                                    step="0.1"
                                    min="1"
                                    max="6"
                                    value={definitiveExamGrade || ''}
                                    onChange={(e) => {
                                      const value = parseTenthGrade(e.target.value);
                                      if (value !== null) {
                                        setFinalExamGrades({ ...finalExamGrades, [subject]: value });
                                      } else if (e.target.value === '') {
                                        setFinalExamGrades({ ...finalExamGrades, [subject]: '' });
                                      }
                                    }}
                                    onBlur={async (e) => {
                                      const value = parseTenthGrade(e.target.value);
                                      if (value !== null) {
                                        setFinalExamGrades({ ...finalExamGrades, [subject]: value });
                                        triggerCelebration(`bm-${subject}`);
                                        if (user && database.userId && database.setFinalExamGrade) {
                                          await database.setFinalExamGrade(subject, value).catch(err => console.warn('Error saving definitive exam grade:', err.message || err));
                                        }
                                      }
                                    }}
                                    className="w-full p-2 border border-gray-300 rounded-md bg-white"
                                  />
                                </div>
                              </div>
                              {definitiveExamGrade && (
                                <div className="text-xs text-gray-600 mb-3">
                                  Simulation deaktiviert – die definitive Note ist gespeichert.
                                </div>
                              )}
                            </div>
                          )}

                          {maturnote && (
                            <div className="bg-white rounded-lg border border-green-100 p-3 text-center">
                              <div className="text-xs text-gray-600 mb-1">Maturnote</div>
                              <div className={`text-2xl font-bold ${maturnote >= 5.5 ? 'text-green-700' :
                                maturnote >= 4.0 ? 'text-blue-700' :
                                  'text-red-700'
                                }`}>
                                {maturnote.toFixed(1)}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

            </div>
          )}
        </main>

        {/* Footer: extra bottom room on phones so the floating help button never covers the links */}
        <div className="mt-8 pb-16 sm:pb-0">
          <MiniFooter />
        </div>

        {/* Floating Help Button to Restart Tour */}
        <button
          type="button"
          onClick={() => { setRunTour(true); window.scrollTo(0,0); }}
          className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 w-12 h-12 bg-indigo-600 text-white rounded-full shadow-lg flex items-center justify-center hover:bg-indigo-700 transition-colors z-[9000]"
          title="Tutorial starten"
          aria-label="Tutorial starten"
        >
          <CircleHelp className="w-6 h-6" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
