import React, { useEffect, useMemo, useState } from 'react';

type ActiveTab = 'gpa' | 'simulator';

interface Course {
  id: string;
  name: string;
  credits: number;
  useComponents: boolean;
  directScore: number;
  ccScore: number;
  ccWeight: number;
  gkScore: number;
  gkWeight: number;
  ckScore: number;
  ckWeight: number;
}

interface SimulatorState {
  ccScore: number;
  ccWeight: number;
  gkScore: number;
  gkWeight: number;
  ckWeight: number;
  testFinalScore: number;
}

interface GradeMapping {
  letter: string;
  gpa4: number;
  rangeLabel: string;
  tone: 'excellent' | 'good' | 'fair' | 'average' | 'fail';
}

interface StudentProfile {
  id: string;
  mssv: string;
  name: string;
}

const STORAGE_COURSES_LEGACY_KEY = 'gpa_grade_simulator_courses_v1';
const STORAGE_SIM_LEGACY_KEY = 'gpa_grade_simulator_sim_v1';
const STORAGE_ROSTER_KEY = 'gpa_grade_simulator_roster_v1';
const STORAGE_ACTIVE_STUDENT_KEY = 'gpa_grade_simulator_active_student_v1';

const DEFAULT_ROSTER: StudentProfile[] = [
  { id: '26S1020027', mssv: '26S1020027', name: 'Huỳnh Thị Diễm Hằng' },
  { id: '26S1020046', mssv: '26S1020046', name: 'Nguyễn Đức Bảo Huy' },
  { id: '26S1020060', mssv: '26S1020060', name: 'Nguyễn Viết Liêm' },
  { id: '26S1020067', mssv: '26S1020067', name: 'Nguyễn Văn Phi Long' },
  { id: '26S1020071', mssv: '26S1020071', name: 'Nguyễn Nhật Thư Mai' },
  { id: '26S1020084', mssv: '26S1020084', name: 'Nguyễn Minh Ngọc' },
  { id: '26S1020086', mssv: '26S1020086', name: 'Bùi Hữu Nguyên' },
  { id: '26S1020098', mssv: '26S1020098', name: 'Đinh Gia Như' },
  { id: '26S1020109', mssv: '26S1020109', name: 'Phan Hoàng Phương' },
  { id: '26S1020114', mssv: '26S1020114', name: 'Nguyễn Thanh Sang' },
  { id: '26S1020131', mssv: '26S1020131', name: 'Nguyễn Quang Thọ' },
  { id: '26S1020136', mssv: '26S1020136', name: 'Đặng Thị Thủy Tiên' },
  { id: '26S1020146', mssv: '26S1020146', name: 'Nguyễn Hoàng Trung' },
];

const GRADE_SCALE: GradeMapping[] = [
  { letter: 'A', gpa4: 4.0, rangeLabel: '8.5 – 10.0', tone: 'excellent' },
  { letter: 'B+', gpa4: 3.5, rangeLabel: '8.0 – 8.4', tone: 'excellent' },
  { letter: 'B', gpa4: 3.0, rangeLabel: '7.0 – 7.9', tone: 'good' },
  { letter: 'C+', gpa4: 2.5, rangeLabel: '6.5 – 6.9', tone: 'good' },
  { letter: 'C', gpa4: 2.0, rangeLabel: '5.5 – 6.4', tone: 'fair' },
  { letter: 'D+', gpa4: 1.5, rangeLabel: '5.0 – 5.4', tone: 'average' },
  { letter: 'D', gpa4: 1.0, rangeLabel: '4.0 – 4.9', tone: 'average' },
  { letter: 'F', gpa4: 0.0, rangeLabel: 'Dưới 4.0', tone: 'fail' },
];

const SAMPLE_COURSES: Course[] = [
  {
    id: 'course-sample-1',
    name: 'Toán cao cấp',
    credits: 3,
    useComponents: true,
    directScore: 8.4,
    ccScore: 9.0,
    ccWeight: 10,
    gkScore: 8.0,
    gkWeight: 30,
    ckScore: 8.5,
    ckWeight: 60,
  },
  {
    id: 'course-sample-2',
    name: 'Lập trình cơ bản',
    credits: 4,
    useComponents: true,
    directScore: 8.9,
    ccScore: 9.5,
    ccWeight: 10,
    gkScore: 8.5,
    gkWeight: 30,
    ckScore: 9.0,
    ckWeight: 60,
  },
  {
    id: 'course-sample-3',
    name: 'Tiếng Anh',
    credits: 2,
    useComponents: false,
    directScore: 7.6,
    ccScore: 8.0,
    ccWeight: 10,
    gkScore: 7.5,
    gkWeight: 30,
    ckScore: 7.6,
    ckWeight: 60,
  },
];

const DEFAULT_SIMULATOR: SimulatorState = {
  ccScore: 8.5,
  ccWeight: 10,
  gkScore: 7.5,
  gkWeight: 30,
  ckWeight: 60,
  testFinalScore: 8.0,
};

const SIMULATOR_TARGETS = [
  { label: 'Qua môn', letter: 'D', gpa4: 1.0, targetScore: 4.0 },
  { label: 'Đạt C', letter: 'C', gpa4: 2.0, targetScore: 5.5 },
  { label: 'Đạt B', letter: 'B', gpa4: 3.0, targetScore: 7.0 },
  { label: 'Đạt B+', letter: 'B+', gpa4: 3.5, targetScore: 8.0 },
  { label: 'Đạt A', letter: 'A', gpa4: 4.0, targetScore: 8.5 },
];

function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function roundToOneDecimal(value: number): number {
  return Math.round(clampNumber(value, 0, 10) * 10) / 10;
}

function convertToVietnameseGrade(score10: number): GradeMapping {
  const rounded = roundToOneDecimal(score10);
  if (rounded >= 8.5) return GRADE_SCALE[0];
  if (rounded >= 8.0) return GRADE_SCALE[1];
  if (rounded >= 7.0) return GRADE_SCALE[2];
  if (rounded >= 6.5) return GRADE_SCALE[3];
  if (rounded >= 5.5) return GRADE_SCALE[4];
  if (rounded >= 5.0) return GRADE_SCALE[5];
  if (rounded >= 4.0) return GRADE_SCALE[6];
  return GRADE_SCALE[7];
}

function getAcademicStanding(gpa4: number, hasCredits: boolean): {
  label: string;
  tone: 'excellent' | 'good' | 'fair' | 'average' | 'fail' | 'neutral';
} {
  if (!hasCredits) return { label: 'Chưa có dữ liệu', tone: 'neutral' };
  const rounded = Math.round(gpa4 * 100) / 100;
  if (rounded >= 3.6) return { label: 'Xuất sắc', tone: 'excellent' };
  if (rounded >= 3.2) return { label: 'Giỏi', tone: 'good' };
  if (rounded >= 2.5) return { label: 'Khá', tone: 'fair' };
  if (rounded >= 2.0) return { label: 'Trung bình', tone: 'average' };
  return { label: 'Yếu', tone: 'fail' };
}

function computeCourseScore10(course: Course): number {
  if (!course.useComponents) {
    return roundToOneDecimal(course.directScore);
  }
  const raw =
    (course.ccScore * course.ccWeight +
      course.gkScore * course.gkWeight +
      course.ckScore * course.ckWeight) /
    100;
  return roundToOneDecimal(raw);
}

function sanitizeCourses(raw: unknown): Course[] | null {
  if (!Array.isArray(raw)) return null;
  const cleaned: Course[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    cleaned.push({
      id: typeof obj.id === 'string' && obj.id ? obj.id : `course-${cleaned.length + 1}`,
      name: typeof obj.name === 'string' ? obj.name : 'Môn học',
      credits: Math.round(clampNumber(Number(obj.credits ?? 3), 1, 10)),
      useComponents: Boolean(obj.useComponents),
      directScore: clampNumber(Number(obj.directScore ?? 0), 0, 10),
      ccScore: clampNumber(Number(obj.ccScore ?? 0), 0, 10),
      ccWeight: clampNumber(Number(obj.ccWeight ?? 10), 0, 100),
      gkScore: clampNumber(Number(obj.gkScore ?? 0), 0, 10),
      gkWeight: clampNumber(Number(obj.gkWeight ?? 30), 0, 100),
      ckScore: clampNumber(Number(obj.ckScore ?? 0), 0, 10),
      ckWeight: clampNumber(Number(obj.ckWeight ?? 60), 0, 100),
    });
  }
  return cleaned;
}

function cloneSampleCourses(): Course[] {
  return SAMPLE_COURSES.map((c) => ({ ...c }));
}

function getAccountKey(student: StudentProfile | null): string {
  return student ? student.id : 'guest';
}

function getCoursesStorageKey(accountKey: string): string {
  return `gpa_grade_simulator_courses_v2_${accountKey}`;
}

function getSimStorageKey(accountKey: string): string {
  return `gpa_grade_simulator_sim_v2_${accountKey}`;
}

function normalizeSearchText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

function loadRoster(): StudentProfile[] {
  try {
    const saved = localStorage.getItem(STORAGE_ROSTER_KEY);
    if (!saved) return DEFAULT_ROSTER;
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_ROSTER;
    const cleaned: StudentProfile[] = [];
    const seen = new Set<string>();
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      const mssv = typeof obj.mssv === 'string' ? obj.mssv.trim() : '';
      const name = typeof obj.name === 'string' ? obj.name.trim() : '';
      const id = typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : mssv;
      if (!mssv || !name || seen.has(id.toUpperCase())) continue;
      seen.add(id.toUpperCase());
      cleaned.push({ id, mssv, name });
    }
    return cleaned.length > 0 ? cleaned : DEFAULT_ROSTER;
  } catch {
    return DEFAULT_ROSTER;
  }
}

function loadActiveStudentId(): string | null {
  try {
    const saved = localStorage.getItem(STORAGE_ACTIVE_STUDENT_KEY);
    if (!saved || saved === 'guest') return null;
    return saved;
  } catch {
    return null;
  }
}

function loadCoursesForAccount(accountKey: string): Course[] {
  try {
    const saved = localStorage.getItem(getCoursesStorageKey(accountKey));
    if (saved) {
      const parsed = JSON.parse(saved);
      const sanitized = sanitizeCourses(parsed);
      if (sanitized) return sanitized;
    }
    if (accountKey === 'guest') {
      const legacy = localStorage.getItem(STORAGE_COURSES_LEGACY_KEY);
      if (legacy) {
        const parsed = JSON.parse(legacy);
        const sanitized = sanitizeCourses(parsed);
        if (sanitized) return sanitized;
      }
    }
    return cloneSampleCourses();
  } catch {
    return cloneSampleCourses();
  }
}

function loadSimulatorForAccount(accountKey: string): SimulatorState {
  try {
    const saved =
      localStorage.getItem(getSimStorageKey(accountKey)) ??
      (accountKey === 'guest' ? localStorage.getItem(STORAGE_SIM_LEGACY_KEY) : null);
    if (!saved) return { ...DEFAULT_SIMULATOR };
    const parsed = JSON.parse(saved) as Partial<SimulatorState>;
    return {
      ccScore: clampNumber(Number(parsed.ccScore ?? DEFAULT_SIMULATOR.ccScore), 0, 10),
      ccWeight: clampNumber(Number(parsed.ccWeight ?? DEFAULT_SIMULATOR.ccWeight), 0, 100),
      gkScore: clampNumber(Number(parsed.gkScore ?? DEFAULT_SIMULATOR.gkScore), 0, 10),
      gkWeight: clampNumber(Number(parsed.gkWeight ?? DEFAULT_SIMULATOR.gkWeight), 0, 100),
      ckWeight: clampNumber(Number(parsed.ckWeight ?? DEFAULT_SIMULATOR.ckWeight), 0, 100),
      testFinalScore: clampNumber(Number(parsed.testFinalScore ?? DEFAULT_SIMULATOR.testFinalScore), 0, 10),
    };
  } catch {
    return { ...DEFAULT_SIMULATOR };
  }
}

interface NumericInputProps {
  id?: string;
  value: number;
  onChange: (next: number) => void;
  min: number;
  max: number;
  step?: number;
  integer?: boolean;
  ariaLabel: string;
  className?: string;
  suffix?: string;
}

function NumericInput({
  id,
  value,
  onChange,
  min,
  max,
  step = 0.1,
  integer = false,
  ariaLabel,
  className = '',
  suffix,
}: NumericInputProps) {
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    if (!focused) {
      setDraft(String(value));
    }
  }, [value, focused]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const normalized = e.target.value.replace(',', '.');
    if (normalized === '') {
      setDraft('');
      return;
    }

    const pattern = integer ? /^\d*$/ : /^\d*\.?\d*$/;
    if (!pattern.test(normalized)) {
      return;
    }

    const parsed = integer ? parseInt(normalized, 10) : parseFloat(normalized);
    if (!Number.isNaN(parsed)) {
      if (parsed > max) {
        setDraft(String(max));
        onChange(max);
        return;
      }
      if (parsed >= min) {
        onChange(integer ? Math.round(parsed) : parsed);
      }
    }
    setDraft(normalized);
  };

  const handleBlur = () => {
    setFocused(false);
    if (draft === '' || draft === '.') {
      setDraft(String(min));
      onChange(min);
      return;
    }
    const parsed = integer ? parseInt(draft, 10) : parseFloat(draft);
    const clamped = clampNumber(
      Number.isNaN(parsed) ? min : integer ? Math.round(parsed) : Math.round(parsed * 100) / 100,
      min,
      max
    );
    setDraft(String(clamped));
    onChange(clamped);
  };

  return (
    <div className="relative flex items-center">
      <input
        id={id}
        type="text"
        inputMode={integer ? 'numeric' : 'decimal'}
        aria-label={ariaLabel}
        value={focused ? draft : String(value)}
        onFocus={(e) => {
          setFocused(true);
          setDraft(String(value));
          e.currentTarget.select();
        }}
        onChange={handleChange}
        onBlur={handleBlur}
        data-step={step}
        className={`w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-mono text-sm text-slate-900 tabular-nums transition-colors focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 ${
          suffix ? 'pr-7' : ''
        } ${className}`}
      />
      {suffix && (
        <span className="pointer-events-none absolute right-2.5 font-mono text-xs text-slate-400">
          {suffix}
        </span>
      )}
    </div>
  );
}

function toneTextClass(tone: GradeMapping['tone'] | 'neutral'): string {
  switch (tone) {
    case 'excellent':
      return 'text-emerald-700';
    case 'good':
      return 'text-blue-700';
    case 'fair':
      return 'text-slate-800';
    case 'average':
      return 'text-amber-700';
    case 'fail':
      return 'text-red-700';
    default:
      return 'text-slate-500';
  }
}

function toneBoxClass(tone: GradeMapping['tone']): string {
  switch (tone) {
    case 'excellent':
      return 'border-emerald-200 bg-emerald-50 text-emerald-800';
    case 'good':
      return 'border-blue-200 bg-blue-50 text-blue-800';
    case 'fair':
      return 'border-slate-200 bg-slate-100 text-slate-800';
    case 'average':
      return 'border-amber-200 bg-amber-50 text-amber-800';
    case 'fail':
      return 'border-red-200 bg-red-50 text-red-800';
  }
}

/* Simple inline SVG icons (no external assets) */
function IconBook({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
      <path d="M8 7h8" />
      <path d="M8 11h6" />
    </svg>
  );
}

function IconPlus({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </svg>
  );
}

function IconTrash({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 6h18" />
      <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
      <path d="M19 6v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
    </svg>
  );
}

function IconSave({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
      <polyline points="17 21 17 13 7 13 7 21" />
      <polyline points="7 3 7 8 15 8" />
    </svg>
  );
}

function IconRotateCcw({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  );
}

function IconAlertTriangle({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
    </svg>
  );
}

function IconCheckCircle({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

function IconXCircle({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <path d="m15 9-6 6" />
      <path d="m9 9 6 6" />
    </svg>
  );
}

function IconTarget({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="6" />
      <circle cx="12" cy="12" r="2" />
    </svg>
  );
}

function IconChevronDown({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function IconUser({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

function IconLogOut({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" x2="9" y1="12" y2="12" />
    </svg>
  );
}

function IconSearch({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}

function IconClose({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('gpa');
  const [roster, setRoster] = useState<StudentProfile[]>(() => loadRoster());
  const [activeStudentId, setActiveStudentId] = useState<string | null>(() => {
    const initialRoster = loadRoster();
    const savedId = loadActiveStudentId();
    if (!savedId) return null;
    return initialRoster.some((s) => s.id === savedId) ? savedId : null;
  });

  const activeStudent = useMemo(
    () => roster.find((s) => s.id === activeStudentId) ?? null,
    [roster, activeStudentId]
  );
  const accountKey = getAccountKey(activeStudent);

  const [courses, setCourses] = useState<Course[]>(() => {
    const initialRoster = loadRoster();
    const savedId = loadActiveStudentId();
    const validId = savedId && initialRoster.some((s) => s.id === savedId) ? savedId : 'guest';
    return loadCoursesForAccount(validId);
  });

  const [sim, setSim] = useState<SimulatorState>(() => {
    const initialRoster = loadRoster();
    const savedId = loadActiveStudentId();
    const validId = savedId && initialRoster.some((s) => s.id === savedId) ? savedId : 'guest';
    return loadSimulatorForAccount(validId);
  });

  const [notice, setNotice] = useState<string | null>(null);
  const [showScaleRef, setShowScaleRef] = useState<boolean>(false);

  // Class Roster Login Modal state
  const [isLoginModalOpen, setIsLoginModalOpen] = useState<boolean>(false);
  const [rosterSearch, setRosterSearch] = useState<string>('');
  const [newStudentName, setNewStudentName] = useState<string>('');
  const [newStudentMssv, setNewStudentMssv] = useState<string>('');
  const [addStudentError, setAddStudentError] = useState<string | null>(null);
  const [showAddStudentForm, setShowAddStudentForm] = useState<boolean>(false);

  // Persist roster
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ROSTER_KEY, JSON.stringify(roster));
    } catch {
      // Ignore storage quota errors
    }
  }, [roster]);

  // Persist active account ID
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ACTIVE_STUDENT_KEY, activeStudentId ?? 'guest');
    } catch {
      // Ignore storage quota errors
    }
  }, [activeStudentId]);

  // Auto-persist courses & simulator per active account
  useEffect(() => {
    try {
      localStorage.setItem(getCoursesStorageKey(accountKey), JSON.stringify(courses));
    } catch {
      // Ignore storage quota errors
    }
  }, [courses, accountKey]);

  useEffect(() => {
    try {
      localStorage.setItem(getSimStorageKey(accountKey), JSON.stringify(sim));
    } catch {
      // Ignore storage quota errors
    }
  }, [sim, accountKey]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 2800);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (!isLoginModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsLoginModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isLoginModalOpen]);

  const semesterSummary = useMemo(() => {
    if (courses.length === 0) {
      return {
        totalCredits: 0,
        avg10: 0,
        gpa4: 0,
        standing: getAcademicStanding(0, false),
      };
    }

    let totalCredits = 0;
    let sumWeighted10 = 0;
    let sumWeighted4 = 0;

    for (const course of courses) {
      const credits = Math.round(clampNumber(course.credits, 1, 10));
      const score10 = computeCourseScore10(course);
      const mapped = convertToVietnameseGrade(score10);

      totalCredits += credits;
      sumWeighted10 += score10 * credits;
      sumWeighted4 += mapped.gpa4 * credits;
    }

    if (totalCredits === 0) {
      return {
        totalCredits: 0,
        avg10: 0,
        gpa4: 0,
        standing: getAcademicStanding(0, false),
      };
    }

    const avg10 = sumWeighted10 / totalCredits;
    const gpa4 = sumWeighted4 / totalCredits;

    return {
      totalCredits,
      avg10,
      gpa4,
      standing: getAcademicStanding(gpa4, true),
    };
  }, [courses]);

  const handleAddCourse = () => {
    const newId = `course-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setCourses((prev) => [
      ...prev,
      {
        id: newId,
        name: `Môn học ${prev.length + 1}`,
        credits: 3,
        useComponents: true,
        directScore: 7.5,
        ccScore: 8.5,
        ccWeight: 10,
        gkScore: 7.5,
        gkWeight: 30,
        ckScore: 7.5,
        ckWeight: 60,
      },
    ]);
  };

  const handleUpdateCourse = <K extends keyof Course>(id: string, field: K, value: Course[K]) => {
    setCourses((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        if (field === 'useComponents' && value === false) {
          // Sync directScore to the latest component result when switching to direct entry
          return {
            ...c,
            useComponents: false,
            directScore: computeCourseScore10(c),
          };
        }
        return { ...c, [field]: value };
      })
    );
  };

  const handleDeleteCourse = (id: string) => {
    setCourses((prev) => prev.filter((c) => c.id !== id));
  };

  const switchAccount = (nextStudent: StudentProfile | null) => {
    // Ensure current account data is flushed before switching
    try {
      localStorage.setItem(getCoursesStorageKey(accountKey), JSON.stringify(courses));
      localStorage.setItem(getSimStorageKey(accountKey), JSON.stringify(sim));
    } catch {
      // Ignore storage errors
    }

    const nextKey = getAccountKey(nextStudent);
    setActiveStudentId(nextStudent ? nextStudent.id : null);
    setCourses(loadCoursesForAccount(nextKey));
    setSim(loadSimulatorForAccount(nextKey));
    setIsLoginModalOpen(false);
    setAddStudentError(null);
    setNotice(
      nextStudent
        ? `Đã đăng nhập: ${nextStudent.name} (${nextStudent.mssv})`
        : 'Đã chuyển sang Chế độ khách'
    );
  };

  const handleAddStudentToRoster = (andLogin: boolean) => {
    const trimmedName = newStudentName.trim();
    const trimmedMssv = newStudentMssv.trim().toUpperCase();

    if (!trimmedName || !trimmedMssv) {
      setAddStudentError('Vui lòng nhập đầy đủ Họ và tên và MSSV.');
      return;
    }

    const existing = roster.find(
      (s) => s.mssv.toUpperCase() === trimmedMssv || s.id.toUpperCase() === trimmedMssv
    );

    if (existing) {
      setAddStudentError(
        `MSSV ${existing.mssv} đã tồn tại trong danh sách (${existing.name}).`
      );
      return;
    }

    const created: StudentProfile = {
      id: trimmedMssv,
      mssv: trimmedMssv,
      name: trimmedName,
    };

    setRoster((prev) => [...prev, created]);
    setNewStudentName('');
    setNewStudentMssv('');
    setAddStudentError(null);
    setShowAddStudentForm(false);

    if (andLogin) {
      switchAccount(created);
    } else {
      setNotice(`Đã thêm ${created.name} (${created.mssv}) vào danh sách lớp`);
    }
  };

  const filteredRoster = useMemo(() => {
    const q = normalizeSearchText(rosterSearch);
    if (!q) return roster;
    return roster.filter(
      (student) =>
        normalizeSearchText(student.name).includes(q) ||
        normalizeSearchText(student.mssv).includes(q)
    );
  }, [roster, rosterSearch]);

  const handleSaveData = () => {
    try {
      localStorage.setItem(getCoursesStorageKey(accountKey), JSON.stringify(courses));
      localStorage.setItem(getSimStorageKey(accountKey), JSON.stringify(sim));
      setNotice(
        activeStudent
          ? `Đã lưu bảng điểm của ${activeStudent.name} (${activeStudent.mssv})`
          : 'Đã lưu dữ liệu Chế độ khách vào trình duyệt'
      );
    } catch {
      setNotice('Không thể lưu vào trình duyệt');
    }
  };

  const handleRestoreSampleData = () => {
    const sample = cloneSampleCourses();
    setCourses(sample);
    try {
      localStorage.setItem(getCoursesStorageKey(accountKey), JSON.stringify(sample));
    } catch {
      // Ignore storage error
    }
    setNotice('Đã khôi phục 3 môn học mẫu');
  };

  // Simulator calculations
  const simAnalysis = useMemo(() => {
    const totalWeight = Math.round((sim.ccWeight + sim.gkWeight + sim.ckWeight) * 100) / 100;
    const accumulated = (sim.ccScore * sim.ccWeight + sim.gkScore * sim.gkWeight) / 100;

    const results = SIMULATOR_TARGETS.map((target) => {
      if (sim.ckWeight <= 0) {
        const alreadyReached = accumulated >= target.targetScore - 0.0001;
        return {
          ...target,
          status: alreadyReached ? ('guaranteed' as const) : ('impossible' as const),
          requiredScore: alreadyReached ? 0 : Infinity,
          displayScore: alreadyReached ? '0.00' : '—',
        };
      }

      const rawRequired = (target.targetScore - accumulated) / (sim.ckWeight / 100);
      const cleanRequired = Math.round(rawRequired * 10000) / 10000;

      if (cleanRequired <= 0) {
        return {
          ...target,
          status: 'guaranteed' as const,
          requiredScore: 0,
          displayScore: '0.00',
        };
      }

      if (cleanRequired > 10) {
        return {
          ...target,
          status: 'impossible' as const,
          requiredScore: cleanRequired,
          displayScore: cleanRequired.toFixed(2),
        };
      }

      const safeMin = Math.min(10, Math.ceil(cleanRequired * 100) / 100);
      return {
        ...target,
        status: 'achievable' as const,
        requiredScore: safeMin,
        displayScore: safeMin.toFixed(2),
      };
    });

    const hypotheticalRaw = accumulated + (sim.testFinalScore * sim.ckWeight) / 100;
    const hypothetical10 = roundToOneDecimal(hypotheticalRaw);
    const hypotheticalGrade = convertToVietnameseGrade(hypothetical10);

    return {
      totalWeight,
      accumulated,
      results,
      hypothetical10,
      hypotheticalGrade,
    };
  }, [sim]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar Contract: 3 clean single-row zones */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:gap-8">
          {/* Zone 1: Brand Wordmark */}
          <div className="flex items-center gap-2.5 shrink-0">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-700 text-white">
              <IconBook className="h-4 w-4" />
            </span>
            <span className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap sm:text-lg">
              GPA &amp; Grade Simulator
            </span>
          </div>

          {/* Zone 2: Desktop Navigation Tabs */}
          <nav
            aria-label="Chức năng chính"
            className="hidden md:flex items-center gap-6"
          >
            <button
              type="button"
              onClick={() => setActiveTab('gpa')}
              className={`relative py-2 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-sm ${
                activeTab === 'gpa'
                  ? 'text-blue-700'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tính GPA học kỳ
              {activeTab === 'gpa' && (
                <span className="absolute inset-x-0 -bottom-3.5 h-0.5 bg-blue-700" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('simulator')}
              className={`relative py-2 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-sm ${
                activeTab === 'simulator'
                  ? 'text-blue-700'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Giả lập điểm cuối kỳ
              {activeTab === 'simulator' && (
                <span className="absolute inset-x-0 -bottom-3.5 h-0.5 bg-blue-700" />
              )}
            </button>
          </nav>

          {/* Zone 3: Student Account & Login / Switch */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:flex items-center gap-2 text-right">
              <IconUser className="h-4 w-4 text-slate-400 shrink-0" />
              {activeStudent ? (
                <div className="flex items-center gap-1.5 text-sm">
                  <span className="max-w-[180px] truncate font-semibold text-slate-900">
                    {activeStudent.name}
                  </span>
                  <span className="text-slate-300" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-mono text-xs text-slate-600 tabular-nums">
                    {activeStudent.mssv}
                  </span>
                </div>
              ) : (
                <span className="text-sm font-medium text-slate-600 whitespace-nowrap">
                  Chế độ khách
                </span>
              )}
            </div>

            {activeStudent ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setRosterSearch('');
                    setAddStudentError(null);
                    setIsLoginModalOpen(true);
                  }}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 whitespace-nowrap shrink-0 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 sm:text-sm"
                >
                  <span>Đổi tài khoản</span>
                </button>
                <button
                  type="button"
                  onClick={() => switchAccount(null)}
                  title="Đăng xuất về Chế độ khách"
                  aria-label="Đăng xuất về Chế độ khách"
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 whitespace-nowrap shrink-0 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 sm:text-sm"
                >
                  <IconLogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Đăng xuất</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setRosterSearch('');
                  setAddStudentError(null);
                  setIsLoginModalOpen(true);
                }}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
              >
                <IconUser className="h-4 w-4" />
                <span>Đăng nhập</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile Account Status Strip */}
        <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50 px-4 py-2 text-xs sm:hidden">
          <div className="flex min-w-0 items-center gap-1.5 text-slate-700">
            <IconUser className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            {activeStudent ? (
              <span className="truncate font-semibold text-slate-900">
                {activeStudent.name} ·{' '}
                <span className="font-mono font-normal text-slate-600">{activeStudent.mssv}</span>
              </span>
            ) : (
              <span className="font-medium text-slate-600">Đang dùng: Chế độ khách</span>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              setRosterSearch('');
              setAddStudentError(null);
              setIsLoginModalOpen(true);
            }}
            className="shrink-0 font-semibold text-blue-700 hover:underline"
          >
            {activeStudent ? 'Đổi / Thêm SV' : 'Chọn sinh viên'}
          </button>
        </div>

        {/* Mobile Tab Switcher */}
        <div className="border-t border-slate-200 bg-slate-50/70 px-4 py-2 md:hidden">
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-200/70 p-1">
            <button
              type="button"
              onClick={() => setActiveTab('gpa')}
              className={`min-h-[40px] rounded-md px-3 py-1.5 text-sm font-semibold whitespace-nowrap transition-colors ${
                activeTab === 'gpa'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tính GPA học kỳ
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('simulator')}
              className={`min-h-[40px] rounded-md px-3 py-1.5 text-sm font-semibold whitespace-nowrap transition-colors ${
                activeTab === 'simulator'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Giả lập điểm cuối kỳ
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {/* Status Toast Notice */}
        {notice && (
          <div
            role="status"
            aria-live="polite"
            className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900"
          >
            <div className="flex items-center gap-2">
              <IconCheckCircle className="h-4 w-4 shrink-0 text-emerald-700" />
              <span>{notice}</span>
            </div>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-xs font-semibold text-emerald-800 hover:underline"
            >
              Đóng
            </button>
          </div>
        )}

        {activeTab === 'gpa' ? (
          <section aria-labelledby="tab-gpa-heading" className="space-y-6">
            {/* Section Header & Workspace Toolbar */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h1
                  id="tab-gpa-heading"
                  className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl"
                  style={{ textWrap: 'balance' }}
                >
                  Tính điểm học phần &amp; GPA học kỳ
                </h1>
                <p className="mt-1.5 text-sm text-slate-600">
                  Nhập điểm trực tiếp hoặc theo trọng số thành phần · Tự động quy đổi theo thang chuẩn đại học Việt Nam.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={handleSaveData}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-800 whitespace-nowrap transition-colors hover:bg-blue-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                >
                  <IconSave className="h-4 w-4 text-blue-700" />
                  <span>Lưu dữ liệu</span>
                </button>
                <button
                  type="button"
                  onClick={handleRestoreSampleData}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 whitespace-nowrap transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                >
                  <IconRotateCcw className="h-4 w-4 text-slate-500" />
                  <span>Khôi phục dữ liệu mẫu</span>
                </button>
                <button
                  type="button"
                  onClick={handleAddCourse}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                >
                  <IconPlus className="h-4 w-4" />
                  <span>Thêm môn học</span>
                </button>
              </div>
            </div>

            {/* Highlighted Summary Strip (4-column KPI bar with hairline dividers) */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70 px-5 py-3 sm:px-6">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <IconUser className="h-4 w-4 text-blue-700 shrink-0" />
                  {activeStudent ? (
                    <span>
                      Bảng điểm &amp; GPA của {activeStudent.name}{' '}
                      <span className="font-mono text-xs font-medium text-slate-600">
                        ({activeStudent.mssv})
                      </span>
                    </span>
                  ) : (
                    <span>
                      Bảng điểm &amp; GPA <span className="text-slate-400">·</span>{' '}
                      <span className="text-slate-600">Chế độ khách</span>
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setRosterSearch('');
                    setAddStudentError(null);
                    setIsLoginModalOpen(true);
                  }}
                  className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap"
                >
                  {activeStudent ? 'Đổi sinh viên' : 'Đăng nhập theo danh sách lớp'}
                </button>
              </div>
              <div className="grid grid-cols-2 divide-y divide-slate-200 lg:grid-cols-4 lg:divide-x lg:divide-y-0">
                <div className="p-5 sm:p-6">
                  <div className="text-xs font-medium text-slate-500">Điểm GPA (Hệ 4)</div>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="font-mono text-3xl font-bold tracking-tight text-blue-700 tabular-nums sm:text-4xl">
                      {semesterSummary.totalCredits > 0 ? semesterSummary.gpa4.toFixed(2) : '0.00'}
                    </span>
                    <span className="font-mono text-sm text-slate-400">/ 4.00</span>
                  </div>
                </div>

                <div className="border-l border-slate-200 p-5 sm:p-6 lg:border-l-0">
                  <div className="text-xs font-medium text-slate-500">Trung bình học kỳ (Hệ 10)</div>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="font-mono text-3xl font-bold tracking-tight text-slate-900 tabular-nums sm:text-4xl">
                      {semesterSummary.totalCredits > 0 ? semesterSummary.avg10.toFixed(2) : '0.00'}
                    </span>
                    <span className="font-mono text-sm text-slate-400">/ 10.0</span>
                  </div>
                </div>

                <div className="p-5 sm:p-6">
                  <div className="text-xs font-medium text-slate-500">Tổng số tín chỉ</div>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="font-mono text-3xl font-bold tracking-tight text-slate-900 tabular-nums sm:text-4xl">
                      {semesterSummary.totalCredits}
                    </span>
                    <span className="text-sm text-slate-500">
                      {courses.length} môn học
                    </span>
                  </div>
                </div>

                <div className="border-l border-slate-200 p-5 sm:p-6 lg:border-l-0">
                  <div className="text-xs font-medium text-slate-500">Xếp loại học lực</div>
                  <div className="mt-2 flex flex-col gap-1">
                    <span
                      className={`text-2xl font-bold tracking-tight sm:text-3xl ${toneTextClass(
                        semesterSummary.standing.tone
                      )}`}
                    >
                      {semesterSummary.standing.label}
                    </span>
                    <span className="text-xs text-slate-500">
                      Xuất sắc ≥ 3.6 · Giỏi ≥ 3.2 · Khá ≥ 2.5
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Courses List */}
            {courses.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
                <p className="text-base font-semibold text-slate-900">
                  Danh sách môn học đang trống
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  Thêm môn học mới hoặc khôi phục 3 môn học mẫu để bắt đầu tính điểm GPA.
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={handleAddCourse}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
                  >
                    <IconPlus className="h-4 w-4" />
                    <span>Thêm môn học đầu tiên</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRestoreSampleData}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <IconRotateCcw className="h-4 w-4" />
                    <span>Khôi phục dữ liệu mẫu</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white divide-y divide-slate-200">
                {courses.map((course, index) => {
                  const score10 = computeCourseScore10(course);
                  const grade = convertToVietnameseGrade(score10);
                  const weightSum =
                    Math.round((course.ccWeight + course.gkWeight + course.ckWeight) * 100) / 100;
                  const weightMismatch = course.useComponents && weightSum !== 100;

                  return (
                    <div key={course.id} className="p-4 sm:p-6 transition-colors hover:bg-slate-50/50">
                      {/* Top Row of Course: Index, Name, Credits, Mode Toggle, Result Summary, Delete */}
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 lg:flex-1 lg:items-end">
                          {/* Course Name */}
                          <div className="sm:col-span-6 lg:col-span-5">
                            <label
                              htmlFor={`name-${course.id}`}
                              className="mb-1 block text-xs font-medium text-slate-600"
                            >
                              Môn học {index + 1}
                            </label>
                            <input
                              id={`name-${course.id}`}
                              type="text"
                              value={course.name}
                              onChange={(e) => handleUpdateCourse(course.id, 'name', e.target.value)}
                              placeholder="Nhập tên môn học"
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                            />
                          </div>

                          {/* Credits */}
                          <div className="sm:col-span-2">
                            <label
                              htmlFor={`credits-${course.id}`}
                              className="mb-1 block text-xs font-medium text-slate-600"
                            >
                              Tín chỉ (1–10)
                            </label>
                            <NumericInput
                              id={`credits-${course.id}`}
                              value={course.credits}
                              onChange={(val) => handleUpdateCourse(course.id, 'credits', val)}
                              min={1}
                              max={10}
                              step={1}
                              integer
                              ariaLabel={`Số tín chỉ môn ${course.name}`}
                            />
                          </div>

                          {/* Input Mode Switch */}
                          <div className="sm:col-span-4 lg:col-span-5">
                            <span className="mb-1 block text-xs font-medium text-slate-600">
                              Cách nhập điểm
                            </span>
                            <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
                              <button
                                type="button"
                                onClick={() => handleUpdateCourse(course.id, 'useComponents', true)}
                                className={`min-h-[34px] rounded-md px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors ${
                                  course.useComponents
                                    ? 'bg-white text-blue-700 shadow-xs'
                                    : 'text-slate-600 hover:text-slate-900'
                                }`}
                              >
                                Điểm thành phần
                              </button>
                              <button
                                type="button"
                                onClick={() => handleUpdateCourse(course.id, 'useComponents', false)}
                                className={`min-h-[34px] rounded-md px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors ${
                                  !course.useComponents
                                    ? 'bg-white text-blue-700 shadow-xs'
                                    : 'text-slate-600 hover:text-slate-900'
                                }`}
                              >
                                Nhập trực tiếp
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* Live Converted Output & Delete */}
                        <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-3 lg:border-t-0 lg:pt-0 lg:pl-6">
                          <div className="flex items-center gap-5">
                            <div>
                              <div className="text-xs text-slate-500">Tổng kết</div>
                              <div className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                                {score10.toFixed(1)}
                              </div>
                            </div>
                            <div className="h-8 w-px bg-slate-200" aria-hidden="true" />
                            <div>
                              <div className="text-xs text-slate-500">Điểm chữ</div>
                              <div
                                className={`inline-flex min-w-[2.5rem] items-center justify-center rounded-md border px-2 py-0.5 font-mono text-sm font-bold tabular-nums ${toneBoxClass(
                                  grade.tone
                                )}`}
                              >
                                {grade.letter}
                              </div>
                            </div>
                            <div className="h-8 w-px bg-slate-200" aria-hidden="true" />
                            <div>
                              <div className="text-xs text-slate-500">Hệ 4</div>
                              <div className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                                {grade.gpa4.toFixed(1)}
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleDeleteCourse(course.id)}
                            aria-label={`Xóa môn ${course.name}`}
                            title="Xóa môn học"
                            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                          >
                            <IconTrash className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      {/* Second Row: Component Scores OR Direct Score Input */}
                      {course.useComponents ? (
                        <div className="mt-4 pt-4 border-t border-slate-100">
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                            {/* Chuyên cần */}
                            <div className="rounded-lg bg-slate-50 p-3">
                              <div className="mb-2 flex items-center justify-between">
                                <span className="text-xs font-semibold text-slate-700">
                                  Chuyên cần
                                </span>
                                <span className="font-mono text-xs text-slate-500 tabular-nums">
                                  Mặc định 10%
                                </span>
                              </div>
                              <div className="grid grid-cols-2 gap-2">
                                <div>
                                  <label
                                    htmlFor={`cc-score-${course.id}`}
                                    className="mb-1 block text-[11px] text-slate-500"
                                  >
                                    Điểm (0–10)
                                  </label>
                                  <NumericInput
                                    id={`cc-score-${course.id}`}
                                    value={course.ccScore}
                                    onChange={(val) =>
                                      handleUpdateCourse(course.id, 'ccScore', val)
                                    }
                                    min={0}
                                    max={10}
                                    ariaLabel={`Điểm chuyên cần môn ${course.name}`}
                                  />
                                </div>
                                <div>
                                  <label
                                    htmlFor={`cc-weight-${course.id}`}
                                    className="mb-1 block text-[11px] text-slate-500"
                                  >
                                    Trọng số
                                  </label>
                                  <NumericInput
                                    id={`cc-weight-${course.id}`}
                                    value={course.ccWeight}
                                    onChange={(val) =>
                                      handleUpdateCourse(course.id, 'ccWeight', val)
                                    }
                                    min={0}
                                    max={100}
                                    step={1}
                                    suffix="%"
                                    ariaLabel={`Trọng số chuyên cần môn ${course.name}`}
                                  />
                                </div>
                              </div>
                            </div>

                            {/* Giữa kỳ */}
                            <div className="rounded-lg bg-slate-50 p-3">
                              <div className="mb-2 flex items-center justify-between">
                                <span className="text-xs font-semibold text-slate-700">
                                  Giữa kỳ
                                </span>
                                <span className="font-mono text-xs text-slate-500 tabular-nums">
                                  Mặc định 30%
                                </span>
                              </div>
                              <div className="grid grid-cols-2 gap-2">
                                <div>
                                  <label
                                    htmlFor={`gk-score-${course.id}`}
                                    className="mb-1 block text-[11px] text-slate-500"
                                  >
                                    Điểm (0–10)
                                  </label>
                                  <NumericInput
                                    id={`gk-score-${course.id}`}
                                    value={course.gkScore}
                                    onChange={(val) =>
                                      handleUpdateCourse(course.id, 'gkScore', val)
                                    }
                                    min={0}
                                    max={10}
                                    ariaLabel={`Điểm giữa kỳ môn ${course.name}`}
                                  />
                                </div>
                                <div>
                                  <label
                                    htmlFor={`gk-weight-${course.id}`}
                                    className="mb-1 block text-[11px] text-slate-500"
                                  >
                                    Trọng số
                                  </label>
                                  <NumericInput
                                    id={`gk-weight-${course.id}`}
                                    value={course.gkWeight}
                                    onChange={(val) =>
                                      handleUpdateCourse(course.id, 'gkWeight', val)
                                    }
                                    min={0}
                                    max={100}
                                    step={1}
                                    suffix="%"
                                    ariaLabel={`Trọng số giữa kỳ môn ${course.name}`}
                                  />
                                </div>
                              </div>
                            </div>

                            {/* Cuối kỳ */}
                            <div className="rounded-lg bg-slate-50 p-3">
                              <div className="mb-2 flex items-center justify-between">
                                <span className="text-xs font-semibold text-slate-700">
                                  Cuối kỳ
                                </span>
                                <span className="font-mono text-xs text-slate-500 tabular-nums">
                                  Mặc định 60%
                                </span>
                              </div>
                              <div className="grid grid-cols-2 gap-2">
                                <div>
                                  <label
                                    htmlFor={`ck-score-${course.id}`}
                                    className="mb-1 block text-[11px] text-slate-500"
                                  >
                                    Điểm (0–10)
                                  </label>
                                  <NumericInput
                                    id={`ck-score-${course.id}`}
                                    value={course.ckScore}
                                    onChange={(val) =>
                                      handleUpdateCourse(course.id, 'ckScore', val)
                                    }
                                    min={0}
                                    max={10}
                                    ariaLabel={`Điểm cuối kỳ môn ${course.name}`}
                                  />
                                </div>
                                <div>
                                  <label
                                    htmlFor={`ck-weight-${course.id}`}
                                    className="mb-1 block text-[11px] text-slate-500"
                                  >
                                    Trọng số
                                  </label>
                                  <NumericInput
                                    id={`ck-weight-${course.id}`}
                                    value={course.ckWeight}
                                    onChange={(val) =>
                                      handleUpdateCourse(course.id, 'ckWeight', val)
                                    }
                                    min={0}
                                    max={100}
                                    step={1}
                                    suffix="%"
                                    ariaLabel={`Trọng số cuối kỳ môn ${course.name}`}
                                  />
                                </div>
                              </div>
                            </div>
                          </div>

                          {weightMismatch && (
                            <div
                              role="alert"
                              className="mt-2.5 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800"
                            >
                              <IconAlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
                              <span>
                                Lưu ý: Tổng trọng số thành phần đang là{' '}
                                <strong className="font-mono tabular-nums">{weightSum}%</strong> (nên
                                điều chỉnh cho bằng 100%).
                              </span>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="mt-4 border-t border-slate-100 pt-4">
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
                            <label
                              htmlFor={`direct-${course.id}`}
                              className="text-xs font-semibold text-slate-700"
                            >
                              Điểm tổng kết hệ 10 (0–10):
                            </label>
                            <div className="w-full sm:w-40">
                              <NumericInput
                                id={`direct-${course.id}`}
                                value={course.directScore}
                                onChange={(val) =>
                                  handleUpdateCourse(course.id, 'directScore', val)
                                }
                                min={0}
                                max={10}
                                ariaLabel={`Điểm tổng kết hệ 10 môn ${course.name}`}
                              />
                            </div>
                            <span className="text-xs text-slate-500">
                              Quy đổi trực tiếp sang điểm chữ và hệ 4.
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Collapsible Vietnamese University Grading Scale Reference */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <button
                type="button"
                onClick={() => setShowScaleRef((v) => !v)}
                aria-expanded={showScaleRef}
                className="flex w-full items-center justify-between px-5 py-4 text-left transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <div>
                  <span className="text-sm font-semibold text-slate-900">
                    Bảng quy đổi điểm chuẩn đại học Việt Nam
                  </span>
                  <span className="ml-2 text-xs text-slate-500">
                    · Thang điểm 10 sang điểm chữ &amp; GPA hệ 4
                  </span>
                </div>
                <IconChevronDown
                  className={`h-4 w-4 text-slate-500 transition-transform ${
                    showScaleRef ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {showScaleRef && (
                <div className="border-t border-slate-200 px-5 py-4">
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
                    {GRADE_SCALE.map((row) => (
                      <div
                        key={row.letter}
                        className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-center"
                      >
                        <div className={`font-mono text-lg font-bold ${toneTextClass(row.tone)}`}>
                          {row.letter}
                        </div>
                        <div className="mt-1 font-mono text-xs font-medium text-slate-700 tabular-nums">
                          {row.rangeLabel}
                        </div>
                        <div className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums">
                          Hệ 4: {row.gpa4.toFixed(1)}
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="mt-3 text-xs text-slate-500">
                    Xếp loại học lực theo GPA hệ 4: Xuất sắc (≥ 3.60) · Giỏi (3.20 – 3.59) · Khá (2.50 – 3.19) · Trung bình (2.00 – 2.49) · Yếu (&lt; 2.00).
                  </p>
                </div>
              )}
            </div>
          </section>
        ) : (
          /* TAB 2: GIẢ LẬP ĐIỂM CUỐI KỲ */
          <section aria-labelledby="tab-sim-heading" className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h1
                  id="tab-sim-heading"
                  className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl"
                  style={{ textWrap: 'balance' }}
                >
                  Giả lập điểm thi cuối kỳ cần đạt
                </h1>
                <p className="mt-1.5 text-sm text-slate-600">
                  {activeStudent ? (
                    <>
                      Đang tính mục tiêu cho sinh viên:{' '}
                      <strong className="font-semibold text-slate-900">
                        {activeStudent.name} ({activeStudent.mssv})
                      </strong>
                    </>
                  ) : (
                    <>
                      Đang tính mục tiêu trong{' '}
                      <strong className="font-semibold text-slate-900">Chế độ khách</strong> · Dữ
                      liệu lưu tạm theo phiên dùng thử.
                    </>
                  )}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={handleSaveData}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-800 whitespace-nowrap transition-colors hover:bg-blue-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                >
                  <IconSave className="h-4 w-4 text-blue-700" />
                  <span>Lưu dữ liệu</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSim({ ...DEFAULT_SIMULATOR });
                    setNotice('Đã đặt lại thông số giả lập mặc định');
                  }}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 whitespace-nowrap transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                >
                  <IconRotateCcw className="h-4 w-4 text-slate-500" />
                  <span>Đặt lại mặc định</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
              {/* Left Column: Current Scores & Weights */}
              <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-5">
                <h2 className="text-base font-bold text-slate-900">
                  Thông số điểm quá trình
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Điểm thành phần trong khoảng 0 – 10, tổng trọng số chuẩn là 100%.
                </p>

                <div className="mt-5 space-y-5">
                  {/* Chuyên cần */}
                  <div className="rounded-lg bg-slate-50 p-4">
                    <div className="mb-2.5 text-xs font-semibold text-slate-800">
                      1. Điểm chuyên cần hiện tại
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="sim-cc-score"
                          className="mb-1 block text-xs text-slate-600"
                        >
                          Điểm (0–10)
                        </label>
                        <NumericInput
                          id="sim-cc-score"
                          value={sim.ccScore}
                          onChange={(val) => setSim((s) => ({ ...s, ccScore: val }))}
                          min={0}
                          max={10}
                          ariaLabel="Điểm chuyên cần hiện tại"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="sim-cc-weight"
                          className="mb-1 block text-xs text-slate-600"
                        >
                          Trọng số (%)
                        </label>
                        <NumericInput
                          id="sim-cc-weight"
                          value={sim.ccWeight}
                          onChange={(val) => setSim((s) => ({ ...s, ccWeight: val }))}
                          min={0}
                          max={100}
                          step={1}
                          suffix="%"
                          ariaLabel="Trọng số chuyên cần"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Giữa kỳ */}
                  <div className="rounded-lg bg-slate-50 p-4">
                    <div className="mb-2.5 text-xs font-semibold text-slate-800">
                      2. Điểm giữa kỳ hiện tại
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="sim-gk-score"
                          className="mb-1 block text-xs text-slate-600"
                        >
                          Điểm (0–10)
                        </label>
                        <NumericInput
                          id="sim-gk-score"
                          value={sim.gkScore}
                          onChange={(val) => setSim((s) => ({ ...s, gkScore: val }))}
                          min={0}
                          max={10}
                          ariaLabel="Điểm giữa kỳ hiện tại"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="sim-gk-weight"
                          className="mb-1 block text-xs text-slate-600"
                        >
                          Trọng số (%)
                        </label>
                        <NumericInput
                          id="sim-gk-weight"
                          value={sim.gkWeight}
                          onChange={(val) => setSim((s) => ({ ...s, gkWeight: val }))}
                          min={0}
                          max={100}
                          step={1}
                          suffix="%"
                          ariaLabel="Trọng số giữa kỳ"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Cuối kỳ Weight */}
                  <div className="rounded-lg bg-slate-50 p-4">
                    <label
                      htmlFor="sim-ck-weight"
                      className="mb-2 block text-xs font-semibold text-slate-800"
                    >
                      3. Trọng số bài thi cuối kỳ (%)
                    </label>
                    <NumericInput
                      id="sim-ck-weight"
                      value={sim.ckWeight}
                      onChange={(val) => setSim((s) => ({ ...s, ckWeight: val }))}
                      min={0}
                      max={100}
                      step={1}
                      suffix="%"
                      ariaLabel="Trọng số bài thi cuối kỳ"
                    />
                  </div>
                </div>

                {/* Weight Warning */}
                {simAnalysis.totalWeight !== 100 && (
                  <div
                    role="alert"
                    className="mt-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-800"
                  >
                    <IconAlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                    <span>
                      Tổng trọng số hiện tại là{' '}
                      <strong className="font-mono tabular-nums">
                        {simAnalysis.totalWeight}%
                      </strong>{' '}
                      (khác 100%). Hãy kiểm tra lại tỷ lệ % các đầu điểm.
                    </span>
                  </div>
                )}

                {sim.ckWeight <= 0 && (
                  <div
                    role="alert"
                    className="mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
                  >
                    <IconXCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
                    <span>
                      Trọng số bài thi cuối kỳ đang là 0%, không thể cải thiện điểm qua bài thi cuối kỳ.
                    </span>
                  </div>
                )}

                {/* Accumulated Points Summary */}
                <div className="mt-5 border-t border-slate-200 pt-4 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-medium text-slate-500">
                      Điểm tích lũy trước thi cuối kỳ
                    </div>
                    <div className="text-xs text-slate-500">
                      ({sim.ccScore} × {sim.ccWeight}% + {sim.gkScore} × {sim.gkWeight}%)
                    </div>
                  </div>
                  <div className="font-mono text-2xl font-bold text-blue-700 tabular-nums">
                    {simAnalysis.accumulated.toFixed(2)}
                  </div>
                </div>
              </div>

              {/* Right Column: Target Simulation Results + Interactive What-If Slider */}
              <div className="space-y-6 lg:col-span-7">
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                  <div className="border-b border-slate-200 px-5 py-4 sm:px-6">
                    <div className="flex items-center gap-2">
                      <IconTarget className="h-4 w-4 text-blue-700" />
                      <h2 className="text-base font-bold text-slate-900">
                        Bảng điểm thi cuối kỳ tối thiểu theo mục tiêu
                      </h2>
                    </div>
                  </div>

                  <div className="divide-y divide-slate-200">
                    {simAnalysis.results.map((item) => {
                      const progressWidth =
                        item.status === 'guaranteed'
                          ? 0
                          : item.status === 'impossible'
                          ? 100
                          : clampNumber((item.requiredScore / 10) * 100, 0, 100);

                      return (
                        <div
                          key={item.label}
                          className="px-5 py-4 sm:px-6 transition-colors hover:bg-slate-50/70"
                        >
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex items-center gap-3.5">
                              <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 font-mono text-sm font-bold text-slate-900">
                                {item.letter}
                              </span>
                              <div>
                                <div className="text-sm font-bold text-slate-900">
                                  {item.label}
                                </div>
                                <div className="font-mono text-xs text-slate-500 tabular-nums">
                                  Mục tiêu ≥ {item.targetScore.toFixed(1)} · Hệ 4: {item.gpa4.toFixed(1)}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center justify-between gap-4 sm:justify-end">
                              {item.status === 'guaranteed' ? (
                                <div className="flex items-center gap-2 text-emerald-700">
                                  <IconCheckCircle className="h-4 w-4 shrink-0" />
                                  <span className="text-sm font-bold">Đã chắc chắn đạt</span>
                                </div>
                              ) : item.status === 'impossible' ? (
                                <div className="flex flex-col items-end">
                                  <div className="flex items-center gap-1.5 text-red-700">
                                    <IconXCircle className="h-4 w-4 shrink-0" />
                                    <span className="text-sm font-bold">Không khả thi</span>
                                  </div>
                                  {Number.isFinite(item.requiredScore) && (
                                    <span className="font-mono text-xs text-slate-500 tabular-nums">
                                      (Cần {item.displayScore} / 10)
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <div className="text-right">
                                  <div className="text-xs text-slate-500">Cần tối thiểu</div>
                                  <div className="font-mono text-xl font-bold text-blue-700 tabular-nums">
                                    {item.displayScore}
                                    <span className="ml-1 text-xs font-normal text-slate-400">
                                      / 10
                                    </span>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Clean visual difficulty bar */}
                          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              className={`h-full transition-all duration-200 ${
                                item.status === 'guaranteed'
                                  ? 'bg-emerald-500'
                                  : item.status === 'impossible'
                                  ? 'bg-red-500'
                                  : item.requiredScore >= 8.5
                                  ? 'bg-amber-500'
                                  : 'bg-blue-600'
                              }`}
                              style={{ width: `${progressWidth}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Interactive What-if Final Exam Slider */}
                <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        Thử kéo thanh điểm thi cuối kỳ dự kiến
                      </h3>
                      <p className="text-xs text-slate-500">
                        Xem trước điểm tổng kết học phần nếu bạn đạt mức điểm dưới đây
                      </p>
                    </div>
                    <span className="font-mono text-lg font-bold text-blue-700 tabular-nums">
                      Cuối kỳ: {sim.testFinalScore.toFixed(1)}
                    </span>
                  </div>

                  <div className="mt-4">
                    <input
                      type="range"
                      min={0}
                      max={10}
                      step={0.1}
                      aria-label="Điểm thi cuối kỳ dự kiến"
                      value={sim.testFinalScore}
                      onChange={(e) =>
                        setSim((s) => ({
                          ...s,
                          testFinalScore: clampNumber(parseFloat(e.target.value), 0, 10),
                        }))
                      }
                      className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-blue-700"
                    />
                    <div className="mt-1.5 flex justify-between font-mono text-[11px] text-slate-400 tabular-nums">
                      <span>0.0</span>
                      <span>2.5</span>
                      <span>5.0</span>
                      <span>7.5</span>
                      <span>10.0</span>
                    </div>
                  </div>

                  <div className="mt-5 grid grid-cols-3 divide-x divide-slate-200 rounded-lg border border-slate-200 bg-slate-50 py-3 text-center">
                    <div>
                      <div className="text-xs text-slate-500">Tổng kết hệ 10</div>
                      <div className="mt-0.5 font-mono text-lg font-bold text-slate-900 tabular-nums">
                        {simAnalysis.hypothetical10.toFixed(1)}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">Điểm chữ</div>
                      <div
                        className={`mt-0.5 font-mono text-lg font-bold ${toneTextClass(
                          simAnalysis.hypotheticalGrade.tone
                        )}`}
                      >
                        {simAnalysis.hypotheticalGrade.letter}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">Quy đổi hệ 4</div>
                      <div className="mt-0.5 font-mono text-lg font-bold text-slate-900 tabular-nums">
                        {simAnalysis.hypotheticalGrade.gpa4.toFixed(1)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Class Roster Login & Add Student Modal */}
      {isLoginModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="roster-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsLoginModalOpen(false);
          }}
        >
          <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 id="roster-modal-title" className="text-lg font-bold text-slate-900">
                  Đăng nhập theo danh sách lớp
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Dữ liệu điểm và giả lập được lưu tách biệt cho từng sinh viên.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsLoginModalOpen(false)}
                aria-label="Đóng hộp thoại đăng nhập"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <IconClose className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {/* Current Session Strip */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs">
                <div className="text-slate-700">
                  {activeStudent ? (
                    <>
                      Đang đăng nhập:{' '}
                      <strong className="font-semibold text-slate-900">
                        {activeStudent.name} ({activeStudent.mssv})
                      </strong>
                    </>
                  ) : (
                    <>
                      Trạng thái hiện tại:{' '}
                      <strong className="font-semibold text-slate-900">Chế độ khách</strong>
                    </>
                  )}
                </div>
                {activeStudent ? (
                  <button
                    type="button"
                    onClick={() => switchAccount(null)}
                    className="font-semibold text-slate-700 hover:text-slate-900 hover:underline"
                  >
                    Đăng xuất về Chế độ khách
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsLoginModalOpen(false)}
                    className="font-semibold text-blue-700 hover:underline"
                  >
                    Tiếp tục chế độ khách
                  </button>
                )}
              </div>

              {/* Search Input + Add Student Toggle */}
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={rosterSearch}
                    onChange={(e) => setRosterSearch(e.target.value)}
                    placeholder="Tìm theo họ tên hoặc MSSV..."
                    aria-label="Tìm sinh viên theo họ tên hoặc MSSV"
                    className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddStudentForm((v) => !v);
                    setAddStudentError(null);
                  }}
                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 whitespace-nowrap transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                >
                  <IconPlus className="h-3.5 w-3.5" />
                  <span>Thêm sinh viên vào danh sách lớp</span>
                </button>
              </div>

              {/* Add New Student Inline Form */}
              {showAddStudentForm && (
                <div className="rounded-lg border border-blue-200 bg-blue-50/50 p-4 space-y-3">
                  <div className="text-xs font-bold text-slate-900">
                    Thêm sinh viên mới vào danh sách lớp
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="new-student-name"
                        className="mb-1 block text-xs font-medium text-slate-700"
                      >
                        Họ và tên
                      </label>
                      <input
                        id="new-student-name"
                        type="text"
                        value={newStudentName}
                        onChange={(e) => {
                          setNewStudentName(e.target.value);
                          setAddStudentError(null);
                        }}
                        placeholder="VD: Trần Minh Tuấn"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="new-student-mssv"
                        className="mb-1 block text-xs font-medium text-slate-700"
                      >
                        Mã số sinh viên (MSSV)
                      </label>
                      <input
                        id="new-student-mssv"
                        type="text"
                        value={newStudentMssv}
                        onChange={(e) => {
                          setNewStudentMssv(e.target.value);
                          setAddStudentError(null);
                        }}
                        placeholder="VD: 26S1020150"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                      />
                    </div>
                  </div>

                  {addStudentError && (
                    <div
                      role="alert"
                      className="flex items-center gap-2 text-xs font-medium text-red-700"
                    >
                      <IconAlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      <span>{addStudentError}</span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => handleAddStudentToRoster(false)}
                      className="inline-flex min-h-[36px] items-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      Chỉ thêm vào danh sách
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddStudentToRoster(true)}
                      className="inline-flex min-h-[36px] items-center rounded-lg bg-blue-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800"
                    >
                      Thêm &amp; Đăng nhập ngay
                    </button>
                  </div>
                </div>
              )}

              {/* Roster List */}
              <div>
                <div className="mb-2 flex items-center justify-between text-xs text-slate-500">
                  <span>Danh sách lớp ({roster.length} sinh viên)</span>
                  <span>Chọn một sinh viên để đăng nhập</span>
                </div>

                {filteredRoster.length === 0 ? (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-8 text-center">
                    <p className="text-sm text-slate-600">
                      Không tìm thấy sinh viên phù hợp với từ khóa &ldquo;{rosterSearch}&rdquo;.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddStudentForm(true);
                        if (/^\d|[A-Za-z]\d/.test(rosterSearch.trim())) {
                          setNewStudentMssv(rosterSearch.trim().toUpperCase());
                        } else {
                          setNewStudentName(rosterSearch.trim());
                        }
                        setAddStudentError(null);
                      }}
                      className="mt-3 inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800"
                    >
                      <IconPlus className="h-3.5 w-3.5" />
                      <span>Thêm sinh viên này vào danh sách lớp</span>
                    </button>
                  </div>
                ) : (
                  <div className="max-h-64 overflow-y-auto divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
                    {filteredRoster.map((student, idx) => {
                      const isCurrent = activeStudent?.id === student.id;
                      return (
                        <div
                          key={student.id}
                          className={`flex items-center justify-between gap-3 px-4 py-2.5 transition-colors ${
                            isCurrent ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="w-6 shrink-0 font-mono text-xs text-slate-400 tabular-nums">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <div className="min-w-0">
                              <div className="truncate text-sm font-semibold text-slate-900">
                                {student.name}
                              </div>
                              <div className="font-mono text-xs text-slate-500 tabular-nums">
                                {student.mssv}
                              </div>
                            </div>
                          </div>

                          {isCurrent ? (
                            <span className="shrink-0 text-xs font-semibold text-blue-700">
                              Đang đăng nhập
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => switchAccount(student)}
                              className="inline-flex min-h-[34px] shrink-0 items-center rounded-md border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-800 transition-colors hover:border-blue-600 hover:bg-blue-700 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                            >
                              Đăng nhập
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:px-6">
          <span>GPA &amp; Grade Simulator · Tính điểm học phần &amp; giả lập GPA đại học Việt Nam</span>
          <span>
            {activeStudent
              ? `Phiên làm việc: ${activeStudent.name} (${activeStudent.mssv})`
              : 'Phiên làm việc: Chế độ khách · Lưu cục bộ trên trình duyệt'}
          </span>
        </div>
      </footer>
    </div>
  );
}
