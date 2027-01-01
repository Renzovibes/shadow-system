import React, { useState, useEffect, useMemo } from 'react';
import {
  Flame,
  Shield,
  Swords,
  User,
  Award,
  Plus,
  Minus,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Dumbbell,
  HeartPulse,
  Sparkles,
  Utensils,
  Bell,
  Camera,
  Trash2,
  LogOut,
  RotateCcw,
  ChevronRight,
  Lock,
  Calendar,
} from 'lucide-react';

const STORAGE_KEY = 'shadow_system_arise_v3';

const DAYS_OF_WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DAY_TO_RRULE = {
  Mon: 'MO',
  Tue: 'TU',
  Wed: 'WE',
  Thu: 'TH',
  Fri: 'FR',
  Sat: 'SA',
  Sun: 'SU',
};

function downloadWorkoutCalendarIcs(days, timeStr, trainingStyle) {
  if (!days || days.length === 0) return;
  const [hours, minutes] = (timeStr || '18:00').split(':').map(Number);
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hours, minutes, 0);
  if (start < now) start.setDate(start.getDate() + 1);
  const end = new Date(start.getTime() + 60 * 60 * 1000);

  const fmt = (d) =>
    `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}T${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}00`;

  const byDay = days.map((d) => DAY_TO_RRULE[d]).join(',');
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Shadow System//Workout Reminders//EN',
    'BEGIN:VEVENT',
    `UID:shadow-system-${Date.now()}@shadowsystem.app`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(end)}`,
    `RRULE:FREQ=WEEKLY;BYDAY=${byDay}`,
    `SUMMARY:Shadow System: ${trainingStyle || 'Workout'}`,
    'DESCRIPTION:Complete your Daily Quest to protect your streak and level up!',
    'BEGIN:VALARM',
    'TRIGGER:-PT15M',
    'ACTION:DISPLAY',
    'DESCRIPTION:Shadow System Workout in 15 minutes!',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'shadow-system-workouts.ics';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const TRAINING_STYLES = [
  'Weightlifting',
  'Bodyweight Only',
  'Powerlifting',
  'CrossFit / HIIT',
  'Cardio & Running',
  'Martial Arts / MMA',
  'Yoga & Mobility',
  'Hybrid Athlete',
];

const MANHWA_QUOTES = [
  { text: 'Arise.', author: 'Sung Jin-Woo' },
  { text: 'I alone level up.', author: 'The System' },
  {
    text: "A weak hunter who doesn't fight will always remain weak.",
    author: 'Sung Jin-Woo',
  },
  { text: 'The System uses me, and I use the System.', author: 'Sung Jin-Woo' },
  {
    text: "Don't underestimate me just because I'm E-Rank.",
    author: 'Sung Jin-Woo',
  },
];

const PROTEIN_FOODS = [
  { name: 'Chicken Breast', unit: 'g', baseAmount: 100, protein: 31, category: 'Meat', allowKg: true },
  { name: 'Lean Beef', unit: 'g', baseAmount: 100, protein: 26, category: 'Meat', allowKg: true },
  { name: 'Pork Tenderloin', unit: 'g', baseAmount: 100, protein: 26, category: 'Meat', allowKg: true },
  { name: 'Eggs', unit: 'pcs', baseAmount: 2, protein: 12, category: 'Dairy & Eggs', allowKg: false },
  { name: 'Egg Whites', unit: 'cup', baseAmount: 1, protein: 26, category: 'Dairy & Eggs', allowKg: false },
  { name: 'Greek Yogurt', unit: 'cup', baseAmount: 1, protein: 20, category: 'Dairy & Eggs', allowKg: false },
  { name: 'Whey Protein', unit: 'scoop', baseAmount: 1, protein: 24, category: 'Supplements', allowKg: false },
  { name: 'Canned Tuna', unit: 'can', baseAmount: 1, protein: 28, category: 'Fish', allowKg: false },
  { name: 'Salmon', unit: 'g', baseAmount: 100, protein: 22, category: 'Fish', allowKg: true },
  { name: 'Tofu (firm)', unit: 'g', baseAmount: 100, protein: 15, category: 'Plant', allowKg: true },
  { name: 'Edamame', unit: 'cup', baseAmount: 1, protein: 18, category: 'Plant', allowKg: false },
  { name: 'Lentils (cooked)', unit: 'cup', baseAmount: 1, protein: 18, category: 'Plant', allowKg: false },
];

function getTodayString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getRankFromLevel(level) {
  if (level >= 30) return 'S-Rank';
  if (level >= 20) return 'A-Rank';
  if (level >= 14) return 'B-Rank';
  if (level >= 9) return 'C-Rank';
  if (level >= 5) return 'D-Rank';
  return 'E-Rank';
}

function computeBlueprint(profile) {
  const weightKg = Number(profile.currentWeight) || 70;
  const goalKg = Number(profile.goalWeight) || weightKg;
  const heightM = (Number(profile.heightCm) || 170) / 100;
  const bmi = heightM > 0 ? +(weightKg / (heightM * heightM)).toFixed(1) : 22.0;

  let primaryGoal = 'Maintain & Recomp';
  if (goalKg < weightKg - 1.5) primaryGoal = 'Fat Loss';
  else if (goalKg > weightKg + 1.5) primaryGoal = 'Muscle Gain';

  const levelMult =
    profile.fitnessLevel === 'Advanced'
      ? 1.4
      : profile.fitnessLevel === 'Intermediate'
      ? 1.15
      : 0.9;

  const style = profile.trainingStyle || 'Weightlifting';
  const proteinPerKg =
    style === 'Powerlifting' || style === 'Weightlifting' || style === 'Hybrid Athlete'
      ? primaryGoal === 'Muscle Gain' ? 2.0 : 1.9
      : primaryGoal === 'Muscle Gain' ? 1.8 : primaryGoal === 'Fat Loss' ? 1.8 : 1.5;
  const dailyProtein = Math.round(weightKg * proteinPerKg);
  const dailySteps =
    style === 'Cardio & Running'
      ? Math.round(11000 * levelMult)
      : primaryGoal === 'Fat Loss'
      ? bmi >= 28 ? 8500 : 10000
      : primaryGoal === 'Muscle Gain'
      ? 7000
      : 8000;

  let objectives;
  switch (style) {
    case 'Weightlifting':
      objectives = [
        {
          id: 'obj-1',
          name: primaryGoal === 'Fat Loss' ? 'Compound Superset Sets' : 'Heavy Compound Sets',
          target: Math.round(6 * levelMult),
          unit: 'sets',
          step: 1,
        },
        {
          id: 'obj-2',
          name: 'Accessory Hypertrophy Work',
          target: Math.round(8 * levelMult),
          unit: 'sets',
          step: 1,
        },
        {
          id: 'obj-3',
          name: bmi >= 28 ? 'Incline Walk (Joint-Safe)' : 'Zone-2 Cardio / Steps',
          target: primaryGoal === 'Fat Loss' ? Math.round(25 * levelMult) : Math.round(15 * levelMult),
          unit: 'min',
          step: 5,
        },
        {
          id: 'obj-4',
          name: 'Core Stability Holds',
          target: Math.round(120 * levelMult),
          unit: 'sec',
          step: 30,
        },
      ];
      break;
    case 'Powerlifting':
      objectives = [
        { id: 'obj-1', name: 'Primary Lift Working Sets (S/B/D)', target: Math.round(5 * levelMult), unit: 'sets', step: 1 },
        { id: 'obj-2', name: 'Heavy Variation / Backoff Sets', target: Math.round(6 * levelMult), unit: 'sets', step: 1 },
        { id: 'obj-3', name: 'Accessories (Back / Posterior)', target: Math.round(8 * levelMult), unit: 'sets', step: 1 },
        { id: 'obj-4', name: 'Hip & Thoracic Mobility', target: Math.round(10 * levelMult), unit: 'min', step: 5 },
      ];
      break;
    case 'CrossFit / HIIT':
      objectives = [
        { id: 'obj-1', name: 'MetCon / AMRAP Rounds', target: Math.round(4 * levelMult), unit: 'rounds', step: 1 },
        { id: 'obj-2', name: 'High-Intensity Intervals', target: Math.round(12 * levelMult), unit: 'min', step: 2 },
        { id: 'obj-3', name: 'Explosive Reps (Box/Burpee/KB)', target: Math.round(40 * levelMult), unit: 'reps', step: 5 },
        { id: 'obj-4', name: 'Active Recovery / Cooldown', target: Math.round(10 * levelMult), unit: 'min', step: 5 },
      ];
      break;
    case 'Cardio & Running':
      objectives = [
        { id: 'obj-1', name: bmi >= 28 ? 'Brisk Power Walk' : 'Zone-2 Run / Jog', target: Math.round(25 * levelMult), unit: 'min', step: 5 },
        { id: 'obj-2', name: 'Tempo / Speed Intervals', target: Math.round(10 * levelMult), unit: 'min', step: 2 },
        { id: 'obj-3', name: 'Distance Covered', target: Math.round(4 * levelMult), unit: 'km', step: 1 },
        { id: 'obj-4', name: 'Lower-Body Mobility & Stretch', target: Math.round(10 * levelMult), unit: 'min', step: 5 },
      ];
      break;
    case 'Martial Arts / MMA':
      objectives = [
        { id: 'obj-1', name: 'Shadowboxing / Bag Work', target: Math.round(4 * levelMult), unit: 'rounds', step: 1 },
        { id: 'obj-2', name: 'Jump Rope Conditioning', target: Math.round(10 * levelMult), unit: 'min', step: 2 },
        { id: 'obj-3', name: 'Core & Neck Conditioning', target: Math.round(40 * levelMult), unit: 'reps', step: 5 },
        { id: 'obj-4', name: 'Footwork / Agility Drills', target: Math.round(10 * levelMult), unit: 'min', step: 5 },
      ];
      break;
    case 'Yoga & Mobility':
      objectives = [
        { id: 'obj-1', name: 'Vinyasa / Flow Practice', target: Math.round(20 * levelMult), unit: 'min', step: 5 },
        { id: 'obj-2', name: 'Joint Mobility Circles (CARs)', target: Math.round(10 * levelMult), unit: 'min', step: 5 },
        { id: 'obj-3', name: 'Deep Static Stretching', target: Math.round(12 * levelMult), unit: 'min', step: 2 },
        { id: 'obj-4', name: 'Breathwork / Recovery', target: Math.round(5 * levelMult), unit: 'min', step: 1 },
      ];
      break;
    case 'Hybrid Athlete':
      objectives = [
        { id: 'obj-1', name: 'Compound Strength Sets', target: Math.round(5 * levelMult), unit: 'sets', step: 1 },
        { id: 'obj-2', name: 'Endurance Run / Erg', target: Math.round(20 * levelMult), unit: 'min', step: 5 },
        { id: 'obj-3', name: 'Core & Carry Conditioning', target: Math.round(3 * levelMult), unit: 'rounds', step: 1 },
        { id: 'obj-4', name: 'Mobility & Recovery Work', target: Math.round(10 * levelMult), unit: 'min', step: 5 },
      ];
      break;
    default: // Bodyweight Only
      objectives = [
        {
          id: 'obj-1',
          name: profile.gender === 'Female' ? 'Push-Ups (or Incline)' : 'Push-Ups',
          target: Math.round(35 * levelMult),
          unit: 'reps',
          step: 5,
        },
        {
          id: 'obj-2',
          name: 'Bodyweight Squats',
          target: Math.round(45 * levelMult),
          unit: 'reps',
          step: 5,
        },
        {
          id: 'obj-3',
          name: 'Plank / Core Crunch Volume',
          target: Math.round(35 * levelMult),
          unit: 'reps',
          step: 5,
        },
        {
          id: 'obj-4',
          name: bmi >= 28 ? 'Brisk Walking' : 'Cardio / Jogging',
          target: primaryGoal === 'Fat Loss' ? Math.round(25 * levelMult) : Math.round(15 * levelMult),
          unit: 'min',
          step: 5,
        },
      ];
      break;
  }

  return {
    bmi,
    primaryGoal,
    dailyProtein,
    dailySteps,
    objectives,
  };
}

function cmToFtIn(cm) {
  const totalInches = Math.round((Number(cm) || 0) / 2.54);
  return {
    ft: Math.floor(totalInches / 12),
    in: totalInches % 12,
  };
}

function ftInToCm(ft, inches) {
  return Math.round(((Number(ft) || 0) * 12 + (Number(inches) || 0)) * 2.54);
}

function AriseLogo({ size = 44, customSrc = null }) {
  if (customSrc) {
    return (
      <img
        src={customSrc}
        alt="Sung Jin-Woo"
        style={{ width: size, height: size }}
        className="rounded-2xl object-cover border-2 border-sky-400/60 shadow-[0_0_16px_rgba(56,189,248,0.4)] shrink-0"
      />
    );
  }
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Shadow System Sung Jin-Woo Avatar"
    >
      <defs>
        <radialGradient id="sjAura" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.45" />
          <stop offset="65%" stopColor="#7c3aed" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#060a14" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="sjHair" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#020617" />
        </linearGradient>
      </defs>
      <rect width="100" height="100" rx="24" fill="#070d1c" stroke="#38bdf8" strokeOpacity="0.45" strokeWidth="2.5" />
      <circle cx="50" cy="52" r="40" fill="url(#sjAura)" />
      {/* Jaw / Face */}
      <path d="M30 48 C30 68 41 80 50 84 C59 80 70 68 70 48 L67 34 L33 34 Z" fill="#f1d3bd" />
      {/* Shadow under bangs */}
      <path d="M31 36 Q50 52 69 36 L67 45 Q50 56 33 45 Z" fill="#c9a48d" opacity="0.55" />
      {/* Hair silhouette */}
      <path
        d="M22 44 L26 24 L36 16 L50 13 L64 16 L75 26 L79 44 L71 39 L68 50 L62 37 L54 47 L49 36 L41 48 L35 37 L29 49 Z"
        fill="url(#sjHair)"
      />
      {/* Glowing Electric Blue Eyes */}
      <path d="M35 54 L45 56 L42 59 L35 57 Z" fill="#38bdf8" />
      <path d="M65 54 L55 56 L58 59 L65 57 Z" fill="#38bdf8" />
      <circle cx="40.5" cy="56.5" r="1.4" fill="#e0f2fe" />
      <circle cx="59.5" cy="56.5" r="1.4" fill="#e0f2fe" />
      {/* Nose & Confident Smirk */}
      <path d="M50 60 L49 67 L52 67" stroke="#b98f76" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M44 74 Q50 76 57 73" stroke="#8a604b" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export default function App() {
  const initialData = (() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  })();

  const [profile, setProfile] = useState(initialData?.profile || null);
  const [authUser, setAuthUser] = useState(initialData?.authUser || null);
  const [rpg, setRpg] = useState(
    initialData?.rpg || {
      level: 1,
      xp: 0,
      statPoints: 0,
      stats: { STR: 10, AGI: 10, VIT: 10, END: 10 },
      currentStreak: 0,
      bestStreak: 0,
      streakProtectionCount: 1,
    }
  );
  const [questProgress, setQuestProgress] = useState(initialData?.questProgress || {});
  const [rewardClaimed, setRewardClaimed] = useState(initialData?.rewardClaimed || false);
  const [lastQuestDate, setLastQuestDate] = useState(initialData?.lastQuestDate || getTodayString());
  const [penaltyState, setPenaltyState] = useState(
    initialData?.penaltyState || { active: false, quest: null }
  );
  const [proteinLogs, setProteinLogs] = useState(initialData?.proteinLogs || []);
  const [customGates, setCustomGates] = useState(initialData?.customGates || []);
  const [photos, setPhotos] = useState(initialData?.photos || []);
  const [customAvatar, setCustomAvatar] = useState(initialData?.customAvatar || null);
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    initialData?.notificationsEnabled || false
  );

  const [activeTab, setActiveTab] = useState('quests');
  const [toast, setToast] = useState(null);
  const [restTimer, setRestTimer] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [countdown, setCountdown] = useState('00:00:00');
  const [foodCategory, setFoodCategory] = useState('All');
  const [showFoodPicker, setShowFoodPicker] = useState(false);
  const [foodAmounts, setFoodAmounts] = useState({});
  const [foodUnits, setFoodUnits] = useState({});
  const [newGateName, setNewGateName] = useState('');
  const [newGateDesc, setNewGateDesc] = useState('');

  const showToast = (message, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  // Persist everything to localStorage
  useEffect(() => {
    try {
      const payload = {
        profile,
        authUser,
        rpg,
        questProgress,
        rewardClaimed,
        lastQuestDate,
        penaltyState,
        proteinLogs,
        customGates,
        photos,
        customAvatar,
        notificationsEnabled,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    profile,
    authUser,
    rpg,
    questProgress,
    rewardClaimed,
    lastQuestDate,
    penaltyState,
    proteinLogs,
    customGates,
    photos,
    customAvatar,
    notificationsEnabled,
  ]);

  // Countdown to midnight
  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const midnight = new Date(now);
      midnight.setHours(24, 0, 0, 0);
      const diff = Math.max(0, Math.floor((midnight - now) / 1000));
      const h = String(Math.floor(diff / 3600)).padStart(2, '0');
      const m = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
      const s = String(diff % 60).padStart(2, '0');
      setCountdown(`${h}:${m}:${s}`);
    };
    updateClock();
    const id = setInterval(updateClock, 1000);
    return () => clearInterval(id);
  }, []);

  // Rest timer countdown
  useEffect(() => {
    if (!timerRunning || restTimer <= 0) return;
    const id = setInterval(() => {
      setRestTimer((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          showToast('Rest complete. Next set!', 'success');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning, restTimer]);

  // Automatic midnight reset check
  useEffect(() => {
    const today = getTodayString();
    if (lastQuestDate !== today) {
      if (!rewardClaimed && profile) {
        setPenaltyState({
          active: true,
          quest: {
            title: 'SURVIVE: 4-Minute Penalty Hold',
            detail: 'Complete 40 Squat/Burpee reps or a 4-minute wall sit to escape the Penalty Zone.',
          },
        });
        setRpg((prev) => ({ ...prev, currentStreak: 0 }));
      } else {
        setQuestProgress({});
        setRewardClaimed(false);
        setProteinLogs([]);
      }
      setLastQuestDate(today);
    }
  }, [lastQuestDate, rewardClaimed, profile]);

  const blueprint = useMemo(() => (profile ? computeBlueprint(profile) : null), [profile]);
  const rank = getRankFromLevel(rpg.level);
  const isPenalty = penaltyState.active;

  const allCompleted = useMemo(() => {
    if (!blueprint) return false;
    return blueprint.objectives.every((obj) => (questProgress[obj.id] || 0) >= obj.target);
  }, [blueprint, questProgress]);

  const totalProteinLogged = proteinLogs.reduce((sum, item) => sum + item.protein, 0);

  const handleCompleteAwakening = (newProfile) => {
    setProfile(newProfile);
    setQuestProgress({});
    setRewardClaimed(false);
    setLastQuestDate(getTodayString());
    showToast('Player Awakening complete. Daily Quest generated!', 'success');
  };

  const handleUpdateProfile = (updatedProfile) => {
    setProfile(updatedProfile);
    setQuestProgress({});
    setRewardClaimed(false);
    showToast('Stats updated. Quests recalculated.', 'success');
  };

  const handleStepObjective = (id, delta, target) => {
    setQuestProgress((prev) => {
      const nextVal = Math.max(0, Math.min(target, (prev[id] || 0) + delta));
      return { ...prev, [id]: nextVal };
    });
  };

  const handleClaimReward = () => {
    if (!allCompleted || rewardClaimed) return;
    setRewardClaimed(true);
    setRpg((prev) => {
      const newXp = prev.xp + 100;
      const leveledUp = newXp >= 100;
      const newStreak = prev.currentStreak + 1;
      const bonusToken = newStreak % 7 === 0 ? 1 : 0;
      return {
        ...prev,
        level: leveledUp ? prev.level + 1 : prev.level,
        xp: leveledUp ? newXp - 100 : newXp,
        statPoints: prev.statPoints + 3,
        currentStreak: newStreak,
        bestStreak: Math.max(prev.bestStreak, newStreak),
        streakProtectionCount: prev.streakProtectionCount + bonusToken,
      };
    });
    showToast('Reward claimed: +100 XP & +3 Stat Points!', 'success');
  };

  const handleSpendStat = (statKey) => {
    if (rpg.statPoints <= 0) return;
    setRpg((prev) => ({
      ...prev,
      statPoints: prev.statPoints - 1,
      stats: { ...prev.stats, [statKey]: prev.stats[statKey] + 1 },
    }));
  };

  const handleAddProtein = (food) => {
    const unit = foodUnits[food.name] || food.unit;
    const rawAmount = foodAmounts[food.name] !== undefined ? foodAmounts[food.name] : food.baseAmount;
    const amount = Math.max(0.01, Number(rawAmount) || food.baseAmount);
    const amountInBase = unit === 'kg' && food.unit === 'g' ? amount * 1000 : amount;
    const calculatedProtein = Math.round((food.protein / food.baseAmount) * amountInBase);
    const displayLabel = `${food.name} (${amount} ${unit})`;
    setProteinLogs((prev) => [
      { id: Date.now() + Math.random(), name: displayLabel, protein: calculatedProtein },
      ...prev,
    ]);
    showToast(`Added ${displayLabel} (+${calculatedProtein}g protein)`, 'success');
  };

  const handleSimulateMissedDay = () => {
    setPenaltyState({
      active: true,
      quest: {
        title: 'PENALTY QUEST: SURVIVE',
        detail:
          profile?.fitnessLevel === 'Advanced'
            ? 'Complete 50 Burpees or a 4-minute Wall Sit to unlock the System.'
            : 'Complete 30 Bodyweight Squats & 60s Plank to escape the Penalty Zone.',
      },
    });
    setRpg((prev) => ({ ...prev, currentStreak: 0 }));
    setActiveTab('quests');
    showToast('Penalty Zone activated!', 'error');
  };

  const handleCompletePenalty = () => {
    setPenaltyState({ active: false, quest: null });
    setQuestProgress({});
    setRewardClaimed(false);
    showToast('Penalty cleared. System restored!', 'success');
  };

  const handleToggleNotifications = () => {
    const next = !notificationsEnabled;
    setNotificationsEnabled(next);
    if (next && typeof Notification !== 'undefined' && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }
    showToast(next ? '10:00 PM Daily Quest warning enabled.' : 'Notifications turned off.', 'info');
  };

  const handleResetAllData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setProfile(null);
    setAuthUser(null);
    setCustomAvatar(null);
    setRpg({
      level: 1,
      xp: 0,
      statPoints: 0,
      stats: { STR: 10, AGI: 10, VIT: 10, END: 10 },
      currentStreak: 0,
      bestStreak: 0,
      streakProtectionCount: 1,
    });
    setQuestProgress({});
    setRewardClaimed(false);
    setPenaltyState({ active: false, quest: null });
    setProteinLogs([]);
    setCustomGates([]);
    setPhotos([]);
    setActiveTab('quests');
  };

  // ==========================================
  // PRE-ACCOUNT SIGN-IN & ONBOARDING SCREENS
  // ==========================================

  if (!authUser && !profile) {
    return (
      <AuthWelcomeScreen
        customAvatar={customAvatar}
        onSignIn={(user) => {
          setAuthUser(user);
          showToast(`Signed in via ${user.provider}.`, 'success');
        }}
      />
    );
  }

  if (!profile) {
    return (
      <AwakeningScreen
        customAvatar={customAvatar}
        defaultName={authUser?.name || 'Hunter'}
        onComplete={handleCompleteAwakening}
      />
    );
  }

  const bgMain = isPenalty ? 'bg-[#1a0505]' : 'bg-[#060a14]';
  const cardBg = isPenalty ? 'bg-[#2a0a0a]/90' : 'bg-[#0f172a]/90';
  const cardBorder = isPenalty ? 'border-red-500/40' : 'border-sky-500/25';

  const filteredFoods =
    foodCategory === 'All'
      ? PROTEIN_FOODS
      : PROTEIN_FOODS.filter((f) => f.category === foodCategory);

  const recommendedGatesByStyle = {
    Weightlifting: [
      { id: 'g1', rank: 'E-Rank Gate', minLevel: 1, name: 'Full-Body Foundations', desc: '3 days/week • Barbell & Dumbbell basics' },
      { id: 'g2', rank: 'D-Rank Gate', minLevel: 5, name: 'Upper / Lower Strength Split', desc: '4 days/week • Balanced hypertrophy & strength' },
      { id: 'g3', rank: 'A-Rank Gate', minLevel: 20, name: 'Push / Pull / Legs Raid', desc: '6 days/week • High-volume progression' },
    ],
    'Bodyweight Only': [
      { id: 'g1', rank: 'E-Rank Gate', minLevel: 1, name: 'Calisthenics Awakening', desc: 'Push-ups, squats, planks & joint prep' },
      { id: 'g2', rank: 'D-Rank Gate', minLevel: 5, name: 'Shadow Endurance Circuit', desc: 'Bodyweight supersets & fat-burn intervals' },
      { id: 'g3', rank: 'A-Rank Gate', minLevel: 20, name: 'Monarch Bodyweight Mastery', desc: 'High-rep pull, dip & pistol squat progressions' },
    ],
    Powerlifting: [
      { id: 'g1', rank: 'E-Rank Gate', minLevel: 1, name: 'Linear Strength Base', desc: 'Squat, Bench, Deadlift technique & 5x5' },
      { id: 'g2', rank: 'D-Rank Gate', minLevel: 5, name: 'Upper / Lower Power Split', desc: 'Heavy compounds with variation backoff sets' },
      { id: 'g3', rank: 'A-Rank Gate', minLevel: 20, name: 'S-Rank Peaking Block', desc: 'Low-rep intensity waves toward new 1RMs' },
    ],
    'CrossFit / HIIT': [
      { id: 'g1', rank: 'E-Rank Gate', minLevel: 1, name: 'MetCon Conditioning Base', desc: 'AMRAP circuits & engine building' },
      { id: 'g2', rank: 'D-Rank Gate', minLevel: 5, name: 'EMOM Power Intervals', desc: 'Explosive work-to-rest conditioning blocks' },
      { id: 'g3', rank: 'A-Rank Gate', minLevel: 20, name: 'Dungeon Raid WOD Series', desc: 'High-output barbell, gymnastic & cardio mixes' },
    ],
    'Cardio & Running': [
      { id: 'g1', rank: 'E-Rank Gate', minLevel: 1, name: 'Zone-2 Base Builder', desc: 'Easy aerobic runs & steady endurance' },
      { id: 'g2', rank: 'D-Rank Gate', minLevel: 5, name: '5K / 10K Speed Engine', desc: 'Tempo runs, strides & negative splits' },
      { id: 'g3', rank: 'A-Rank Gate', minLevel: 20, name: 'Shadow Marathon Prep', desc: 'Long runs with threshold conditioning' },
    ],
    'Martial Arts / MMA': [
      { id: 'g1', rank: 'E-Rank Gate', minLevel: 1, name: 'Striker Conditioning', desc: 'Jump rope, shadowboxing & core rounds' },
      { id: 'g2', rank: 'D-Rank Gate', minLevel: 5, name: 'Grappler Strength & Stamina', desc: 'Isometric holds, neck work & explosive hips' },
      { id: 'g3', rank: 'A-Rank Gate', minLevel: 20, name: 'Championship Fight Camp', desc: '5-round anaerobic bursts & recovery flow' },
    ],
    'Yoga & Mobility': [
      { id: 'g1', rank: 'E-Rank Gate', minLevel: 1, name: 'Daily Joint Awakening', desc: 'Full-body CARs & spine decompression' },
      { id: 'g2', rank: 'D-Rank Gate', minLevel: 5, name: 'Dynamic Vinyasa Flow', desc: 'Balance, core control & active flexibility' },
      { id: 'g3', rank: 'A-Rank Gate', minLevel: 20, name: 'Deep Recovery & Breathwork', desc: 'Yin holds, hip openers & nervous system reset' },
    ],
    'Hybrid Athlete': [
      { id: 'g1', rank: 'E-Rank Gate', minLevel: 1, name: 'Strength + Aerobic Base', desc: '3 lifting days paired with 2 Zone-2 runs' },
      { id: 'g2', rank: 'D-Rank Gate', minLevel: 5, name: 'Functional Race Prep', desc: 'Sleds, carries, running & compound lifts' },
      { id: 'g3', rank: 'A-Rank Gate', minLevel: 20, name: 'Monarch Hybrid Split', desc: 'Peak strength without sacrificing endurance' },
    ],
  };

  const recommendedGates =
    recommendedGatesByStyle[profile.trainingStyle] || recommendedGatesByStyle['Weightlifting'];

  return (
    <div className={`min-h-screen w-full ${bgMain} text-white flex justify-center selection:bg-sky-500/30 font-sans`}>
      <style>{`
        @keyframes floatGlow {
          0%, 100% { transform: translateY(0px); filter: drop-shadow(0 0 8px rgba(56,189,248,0.45)); }
          50% { transform: translateY(-4px); filter: drop-shadow(0 0 18px rgba(168,85,247,0.75)); }
        }
        @keyframes tabSlideUp {
          0% { opacity: 0; transform: translateY(12px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        @keyframes modalPop {
          0% { opacity: 0; transform: scale(0.95); }
          100% { opacity: 1; transform: scale(1); }
        }
        .animate-float-glow { animation: floatGlow 3.6s ease-in-out infinite; }
        .animate-tab-in { animation: tabSlideUp 0.28s cubic-bezier(0.16, 1, 0.3, 1) both; }
        .animate-modal-pop { animation: modalPop 0.2s cubic-bezier(0.16, 1, 0.3, 1) both; }
        .btn-tactile { transition: transform 0.12s ease, box-shadow 0.2s ease, background-color 0.2s ease; }
        .btn-tactile:active { transform: scale(0.97); }
      `}</style>

      <div className="relative w-full max-w-md min-h-screen flex flex-col border-x border-slate-900/80 shadow-2xl pb-24">
        {/* Toast */}
        {toast && (
          <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-slate-900/95 border border-sky-400/50 text-xs font-semibold text-white shadow-xl animate-modal-pop">
            {toast.message}
          </div>
        )}

        {/* Top Header */}
        <header className="sticky top-0 z-30 backdrop-blur-md bg-[#060a14]/85 border-b border-slate-800/80 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="animate-float-glow">
              <AriseLogo size={38} customSrc={customAvatar} />
            </div>
            <div>
              <div className="text-sm font-extrabold tracking-tight leading-none">
                {isPenalty ? 'PENALTY ZONE' : 'Shadow System'}
              </div>
              <div className="text-[10px] text-sky-400 font-semibold mt-0.5">
                LV.{rpg.level} • {rank}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs font-bold">
              <Flame className="w-3.5 h-3.5" />
              <span>{rpg.currentStreak}</span>
            </div>
            <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-sky-500/15 border border-sky-400/30 text-sky-300 text-xs font-bold">
              <Shield className="w-3.5 h-3.5" />
              <span>{rpg.streakProtectionCount}</span>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 px-4 py-4 space-y-4 overflow-y-auto">
          {/* ======================= TAB: QUESTS ======================= */}
          {activeTab === 'quests' && (
            <div className="space-y-4 animate-tab-in">
              {isPenalty && penaltyState.quest ? (
                <div className="rounded-2xl border border-red-500/60 bg-red-950/50 p-5 space-y-4 shadow-[0_0_24px_rgba(239,68,68,0.25)]">
                  <div className="flex items-center gap-2 text-red-400">
                    <AlertTriangle className="w-5 h-5" />
                    <span className="text-xs font-bold uppercase tracking-widest">System Penalty</span>
                  </div>
                  <h2 className="text-xl font-extrabold text-white">{penaltyState.quest.title}</h2>
                  <p className="text-sm text-red-100/90 leading-relaxed">{penaltyState.quest.detail}</p>
                  <button
                    onClick={handleCompletePenalty}
                    className="w-full min-h-[48px] rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-sm btn-tactile"
                  >
                    Complete Penalty &amp; Restore System
                  </button>
                </div>
              ) : (
                <>
                  {/* Special Event Banner */}
                  <div className="relative rounded-2xl border border-sky-500/30 bg-gradient-to-br from-[#0f1c3d] via-[#131833] to-[#23123d] p-4 overflow-hidden shadow-xl">
                    <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-sky-400">
                      Happening Now
                    </div>
                    <h2 className="text-lg font-extrabold mt-0.5">
                      Level Up: 30-Day {profile.trainingStyle === 'Weightlifting' ? 'Gym' : 'Bodyweight'} Workout
                    </h2>
                    <div className="flex items-center gap-2 mt-3">
                      {[1, 2, 3, 4, 5].map((node) => (
                        <div
                          key={node}
                          className={`w-6 h-6 rotate-45 rounded-sm border ${
                            rpg.currentStreak >= node
                              ? 'bg-sky-400 border-sky-200 shadow-[0_0_10px_rgba(56,189,248,0.8)]'
                              : 'bg-slate-800/80 border-slate-700'
                          }`}
                        />
                      ))}
                      <span className="text-[11px] text-slate-300 ml-2 font-mono">
                        {rpg.currentStreak}/30 days
                      </span>
                    </div>
                    <div className="mt-3 h-2 w-full rounded-full bg-slate-900/80 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-sky-400 via-amber-300 to-yellow-400 transition-all duration-300"
                        style={{ width: `${Math.min(100, (rpg.currentStreak / 30) * 100)}%` }}
                      />
                    </div>
                  </div>

                  {/* Today's Blueprint Card */}
                  {blueprint && (
                    <div className={`rounded-2xl border p-4 ${cardBg} ${cardBorder} space-y-3`}>
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-[10px] uppercase tracking-wider text-sky-400 font-bold">
                            Today&apos;s Blueprint
                          </div>
                          <div className="text-sm font-bold text-white">{blueprint.primaryGoal}</div>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs font-mono text-slate-300">
                          <Utensils className="w-3.5 h-3.5 text-emerald-400" />
                          <span>
                            {totalProteinLogged}/{blueprint.dailyProtein}g
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="rounded-xl bg-[#070d1c] border border-slate-800 p-2">
                          <div className="text-[10px] text-slate-400">BMI</div>
                          <div className="text-sm font-bold text-white">{blueprint.bmi}</div>
                        </div>
                        <div className="rounded-xl bg-[#070d1c] border border-slate-800 p-2">
                          <div className="text-[10px] text-slate-400">Steps</div>
                          <div className="text-sm font-bold text-sky-300">
                            {blueprint.dailySteps.toLocaleString()}
                          </div>
                        </div>
                        <div className="rounded-xl bg-[#070d1c] border border-slate-800 p-2">
                          <div className="text-[10px] text-slate-400">Protein</div>
                          <div className="text-sm font-bold text-emerald-400">
                            {blueprint.dailyProtein}g
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setShowFoodPicker((prev) => !prev)}
                        className="w-full min-h-[40px] rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/30 text-emerald-300 text-xs font-bold flex items-center justify-center gap-2 btn-tactile"
                      >
                        <Utensils className="w-3.5 h-3.5" />
                        <span>{showFoodPicker ? 'Hide Protein Food Selector' : 'Log Exact Protein Foods'}</span>
                      </button>

                      {showFoodPicker && (
                        <div className="space-y-3 pt-1">
                          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                            {['All', 'Meat', 'Fish', 'Dairy & Eggs', 'Plant', 'Supplements'].map((cat) => (
                              <button
                                key={cat}
                                type="button"
                                onClick={() => setFoodCategory(cat)}
                                className={`px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0 border ${
                                  foodCategory === cat
                                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                                    : 'bg-slate-900 border-slate-800 text-slate-400'
                                }`}
                              >
                                {cat}
                              </button>
                            ))}
                          </div>

                          <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
                            {filteredFoods.map((food) => {
                              const currentUnit = foodUnits[food.name] || food.unit;
                              const currentAmount =
                                foodAmounts[food.name] !== undefined ? foodAmounts[food.name] : food.baseAmount;
                              const numericAmount = Math.max(0, Number(currentAmount) || 0);
                              const amountInBase =
                                currentUnit === 'kg' && food.unit === 'g' ? numericAmount * 1000 : numericAmount;
                              const previewProtein = Math.round((food.protein / food.baseAmount) * amountInBase);

                              return (
                                <div
                                  key={food.name}
                                  className="p-2.5 rounded-xl bg-[#070d1c] border border-slate-800 space-y-2"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="min-w-0">
                                      <div className="text-xs font-semibold text-white truncate">{food.name}</div>
                                      <div className="text-[10px] text-slate-400">
                                        {food.protein}g protein per {food.baseAmount} {food.unit}
                                      </div>
                                    </div>
                                    <span className="text-xs font-bold text-emerald-400 shrink-0">
                                      +{previewProtein}g
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    <input
                                      type="number"
                                      min="0.1"
                                      step={currentUnit === 'kg' ? '0.1' : food.unit === 'g' ? '10' : '1'}
                                      value={currentAmount}
                                      onChange={(e) =>
                                        setFoodAmounts((prev) => ({ ...prev, [food.name]: e.target.value }))
                                      }
                                      className="w-20 min-h-[34px] px-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                                      aria-label={`Amount of ${food.name}`}
                                    />
                                    {food.allowKg ? (
                                      <select
                                        value={currentUnit}
                                        onChange={(e) => {
                                          const nextUnit = e.target.value;
                                          setFoodUnits((prev) => ({ ...prev, [food.name]: nextUnit }));
                                          setFoodAmounts((prev) => ({
                                            ...prev,
                                            [food.name]: nextUnit === 'kg' ? 0.5 : food.baseAmount,
                                          }));
                                        }}
                                        className="min-h-[34px] px-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                                      >
                                        <option value="g">g</option>
                                        <option value="kg">kg</option>
                                      </select>
                                    ) : (
                                      <span className="text-xs text-slate-300 px-1.5">{food.unit}</span>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => handleAddProtein(food)}
                                      className="ml-auto px-3 min-h-[34px] rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/30 text-emerald-300 text-[11px] font-bold shrink-0"
                                    >
                                      + Log
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Daily Quest Objectives */}
                  <div className={`rounded-2xl border p-4 ${cardBg} ${cardBorder} space-y-3`}>
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-sky-400">
                        Daily Quest Objectives
                      </h3>
                      <span className="text-[10px] text-red-400 font-semibold">
                        Penalty if missed
                      </span>
                    </div>

                    <div className="space-y-3">
                      {blueprint?.objectives.map((obj) => {
                        const val = questProgress[obj.id] || 0;
                        const pct = Math.min(100, Math.round((val / obj.target) * 100));
                        const done = val >= obj.target;
                        return (
                          <div key={obj.id} className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className={`font-semibold ${done ? 'text-emerald-300' : 'text-white'}`}>
                                {obj.name}
                              </span>
                              <span className="font-mono text-slate-300">
                                {val}/{obj.target} {obj.unit}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <div className="flex-1 h-2 rounded-full bg-slate-800 overflow-hidden">
                                <div
                                  className={`h-full transition-all duration-300 ${
                                    done ? 'bg-emerald-400' : 'bg-sky-400'
                                  }`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                              <button
                                onClick={() => handleStepObjective(obj.id, -obj.step, obj.target)}
                                className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center"
                                aria-label={`Decrease ${obj.name}`}
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleStepObjective(obj.id, obj.step, obj.target)}
                                className="w-8 h-8 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-300 flex items-center justify-center"
                                aria-label={`Increase ${obj.name}`}
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <button
                      onClick={handleClaimReward}
                      disabled={!allCompleted || rewardClaimed}
                      className={`w-full min-h-[46px] rounded-xl font-bold text-sm flex items-center justify-center gap-2 btn-tactile ${
                        rewardClaimed
                          ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-300'
                          : allCompleted
                          ? 'bg-sky-500 hover:bg-sky-400 text-slate-950 shadow-[0_0_20px_rgba(56,189,248,0.45)]'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        {rewardClaimed
                          ? 'Daily Reward Claimed'
                          : allCompleted
                          ? 'Claim Reward (+100 XP, +3 Stats)'
                          : 'Complete All Objectives to Claim'}
                      </span>
                    </button>
                  </div>

                  {/* Rest Timer */}
                  <div className={`rounded-2xl border p-3 ${cardBg} ${cardBorder} flex items-center justify-between`}>
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                        Rest Timer
                      </div>
                      <div className="text-lg font-mono font-extrabold text-sky-300">
                        {Math.floor(restTimer / 60)}:{String(restTimer % 60).padStart(2, '0')}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {[60, 90, 120].map((sec) => (
                        <button
                          key={sec}
                          onClick={() => {
                            setRestTimer(sec);
                            setTimerRunning(true);
                          }}
                          className="px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold"
                        >
                          {sec}s
                        </button>
                      ))}
                      {timerRunning && (
                        <button
                          onClick={() => setTimerRunning(false)}
                          className="px-2.5 py-2 rounded-lg bg-red-500/20 text-red-300 text-xs font-bold"
                        >
                          Stop
                        </button>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* ======================= TAB: STATUS ======================= */}
          {activeTab === 'status' && (
            <div className="space-y-4 animate-tab-in">
              <div className="relative rounded-2xl border border-slate-700/80 bg-gradient-to-br from-[#0f172a] via-[#111a2e] to-[#1e1233] p-5 overflow-hidden shadow-xl space-y-4">
                <div className="flex items-center gap-4">
                  <div className="animate-float-glow">
                    <AriseLogo size={64} customSrc={customAvatar} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h2 className="text-xl font-extrabold">{profile.name}</h2>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/20 border border-purple-400/40 text-purple-300">
                        {rank}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      Level {rpg.level} • {rpg.xp}/100 XP
                    </div>
                    <div className="mt-2 h-2 rounded-full bg-slate-900 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-sky-400 to-purple-500 transition-all duration-300"
                        style={{ width: `${rpg.xp}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center pt-1">
                  <div className="rounded-xl bg-slate-900/70 p-2">
                    <div className="text-[10px] text-slate-400">Current</div>
                    <div className="text-sm font-bold">{profile.currentWeight} kg</div>
                  </div>
                  <div className="rounded-xl bg-slate-900/70 p-2">
                    <div className="text-[10px] text-slate-400">Goal</div>
                    <div className="text-sm font-bold text-sky-300">{profile.goalWeight} kg</div>
                  </div>
                  <div className="rounded-xl bg-slate-900/70 p-2">
                    <div className="text-[10px] text-slate-400">Best Streak</div>
                    <div className="text-sm font-bold text-amber-300">{rpg.bestStreak}d</div>
                  </div>
                </div>
              </div>

              {/* Core Stats */}
              <div className={`rounded-2xl border p-4 ${cardBg} ${cardBorder} space-y-3`}>
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-sky-400">Core Stats</h3>
                  <span className="text-xs font-bold text-amber-300">
                    Points: {rpg.statPoints}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {Object.entries(rpg.stats).map(([key, val]) => (
                    <div
                      key={key}
                      className="flex items-center justify-between p-3 rounded-xl bg-[#070d1c] border border-slate-800"
                    >
                      <div>
                        <div className="text-[10px] font-bold text-slate-400">{key}</div>
                        <div className="text-lg font-extrabold text-white">{val}</div>
                      </div>
                      <button
                        onClick={() => handleSpendStat(key)}
                        disabled={rpg.statPoints <= 0 || isPenalty}
                        className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                          rpg.statPoints > 0 && !isPenalty
                            ? 'bg-sky-500 text-slate-950 hover:bg-sky-400'
                            : 'bg-slate-800 text-slate-600 cursor-not-allowed'
                        }`}
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <VictoryPhotosSection
                photos={photos}
                onAddPhoto={(photo) => setPhotos((prev) => [photo, ...prev])}
                onDeletePhoto={(id) => setPhotos((prev) => prev.filter((p) => p.id !== id))}
                cardBg={cardBg}
                cardBorder={cardBorder}
              />
            </div>
          )}

          {/* ======================= TAB: DUNGEONS ======================= */}
          {activeTab === 'dungeons' && (
            <div className="space-y-4 animate-tab-in">
              {isPenalty ? (
                <div className="rounded-2xl border border-red-500/40 bg-red-950/30 p-6 text-center space-y-2">
                  <Lock className="w-8 h-8 text-red-400 mx-auto" />
                  <h3 className="text-base font-bold text-red-300">Dungeons Locked</h3>
                  <p className="text-xs text-red-100/80">
                    Clear your Penalty Quest on the Quests tab to re-enter Gates.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-sky-400">
                      Progression Gates ({profile.trainingStyle})
                    </h3>
                    <span className="text-[11px] font-mono text-slate-300">
                      LV.{rpg.level} • {rank}
                    </span>
                  </div>

                  {recommendedGates.map((gate) => {
                    const isUnlocked = rpg.level >= gate.minLevel;
                    const progressPct = Math.min(100, Math.round((rpg.level / gate.minLevel) * 100));

                    return (
                      <div
                        key={gate.id}
                        className={`rounded-2xl border p-4 transition ${
                          isUnlocked
                            ? `${cardBg} ${cardBorder}`
                            : 'bg-[#070d1c]/70 border-slate-800/80 opacity-75'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span
                                className={`text-[10px] font-bold uppercase ${
                                  isUnlocked ? 'text-purple-300' : 'text-slate-500'
                                }`}
                              >
                                {gate.rank}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                                  isUnlocked
                                    ? 'bg-emerald-500/20 border border-emerald-400/30 text-emerald-300'
                                    : 'bg-slate-800 border border-slate-700 text-slate-400'
                                }`}
                              >
                                {isUnlocked ? 'Unlocked' : `Unlocks Lv.${gate.minLevel}`}
                              </span>
                            </div>
                            <div
                              className={`text-sm font-bold mt-1 ${
                                isUnlocked ? 'text-white' : 'text-slate-400'
                              }`}
                            >
                              {gate.name}
                            </div>
                            <div className="text-xs text-slate-400 mt-0.5">{gate.desc}</div>
                          </div>
                          {isUnlocked ? (
                            <ChevronRight className="w-4 h-4 text-sky-400 shrink-0" />
                          ) : (
                            <Lock className="w-4 h-4 text-slate-500 shrink-0" />
                          )}
                        </div>

                        {!isUnlocked && (
                          <div className="mt-3 space-y-1">
                            <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                              <span>Level Progress</span>
                              <span>
                                LV.{rpg.level} / LV.{gate.minLevel}
                              </span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-slate-900 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-sky-500/70 transition-all duration-300"
                                style={{ width: `${progressPct}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ======================= TAB: PROFILE ======================= */}
          {activeTab === 'profile' && (
            <div className="animate-tab-in">
              <ProfileEditor
                profile={profile}
                authUser={authUser}
                customAvatar={customAvatar}
                onUploadAvatar={(dataUrl) => {
                  setCustomAvatar(dataUrl);
                  showToast('App avatar updated!', 'success');
                }}
                onClearAvatar={() => {
                  setCustomAvatar(null);
                  showToast('Reverted to default avatar.', 'info');
                }}
                onSignOut={() => {
                  setAuthUser(null);
                  showToast('Signed out of account.', 'info');
                }}
                onSave={handleUpdateProfile}
                notificationsEnabled={notificationsEnabled}
                onToggleNotifications={handleToggleNotifications}
                onSimulateMissedDay={handleSimulateMissedDay}
                onResetAllData={handleResetAllData}
                cardBg={cardBg}
                cardBorder={cardBorder}
              />
            </div>
          )}
        </main>

        {/* Bottom Navigation */}
        <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md z-30 bg-[#070d1c]/95 backdrop-blur-md border-t border-slate-800 px-2 py-2 grid grid-cols-4 gap-1">
          {[
            { id: 'quests', label: 'Quests', icon: Swords },
            { id: 'status', label: 'Status', icon: Award },
            { id: 'dungeons', label: 'Dungeons', icon: Dumbbell },
            { id: 'profile', label: 'Profile', icon: User },
          ].map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[48px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition ${
                  active ? 'text-sky-400 bg-sky-500/10' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}

// ==========================================
// SUB-COMPONENTS
// ==========================================

function AuthWelcomeScreen({ onSignIn, customAvatar }) {
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [fade, setFade] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => {
      setFade(false);
      setTimeout(() => {
        setQuoteIdx((prev) => (prev + 1) % MANHWA_QUOTES.length);
        setFade(true);
      }, 300);
    }, 4200);
    return () => clearInterval(interval);
  }, []);

  const currentQuote = MANHWA_QUOTES[quoteIdx];

  return (
    <div className="min-h-screen w-full bg-[#060a14] text-white flex justify-center items-center p-4 font-sans">
      <style>{`
        @keyframes floatGlow {
          0%, 100% { transform: translateY(0px); filter: drop-shadow(0 0 12px rgba(56,189,248,0.5)); }
          50% { transform: translateY(-6px); filter: drop-shadow(0 0 24px rgba(168,85,247,0.75)); }
        }
        .animate-float-glow { animation: floatGlow 3.6s ease-in-out infinite; }
      `}</style>
      <div className="relative w-full max-w-md bg-[#0f172a]/95 border border-sky-500/30 rounded-3xl p-7 shadow-2xl overflow-hidden space-y-7">
        <div className="pointer-events-none absolute -top-16 -right-12 w-48 h-48 rounded-full bg-purple-600/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 -left-12 w-48 h-48 rounded-full bg-sky-500/20 blur-3xl" />

        <div className="relative z-10 flex flex-col items-center text-center space-y-4">
          <div className="animate-float-glow">
            <AriseLogo size={88} customSrc={customAvatar} />
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.25em] text-sky-400">
              System Awakening
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight mt-1 bg-gradient-to-r from-white via-sky-200 to-purple-300 bg-clip-text text-transparent">
              Shadow System
            </h1>
          </div>
        </div>

        {/* Rotating Manhwa Quotes */}
        <div className="relative z-10 min-h-[88px] flex flex-col items-center justify-center text-center px-4 py-3 rounded-2xl bg-[#060a14]/70 border border-slate-800/90">
          <p
            className={`text-sm font-medium italic text-sky-100 leading-relaxed transition-opacity duration-300 ${
              fade ? 'opacity-100' : 'opacity-0'
            }`}
          >
            &ldquo;{currentQuote.text}&rdquo;
          </p>
          <span
            className={`text-[10px] font-mono uppercase tracking-widest text-purple-300 mt-1.5 transition-opacity duration-300 ${
              fade ? 'opacity-100' : 'opacity-0'
            }`}
          >
            — {currentQuote.author}
          </span>
        </div>

        {/* Sign-In Buttons */}
        <div className="relative z-10 space-y-2.5">
          <button
            type="button"
            onClick={() =>
              onSignIn({
                provider: 'Google',
                name: 'Hunter',
                email: 'google-player@shadowsystem.app',
              })
            }
            className="w-full min-h-[48px] px-4 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-bold text-sm flex items-center justify-center gap-2.5 shadow-lg transition active:scale-[0.98]"
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            <span>Continue with Google</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onSignIn({
                provider: 'Apple',
                name: 'Hunter',
                email: 'apple-player@shadowsystem.app',
              })
            }
            className="w-full min-h-[48px] px-4 rounded-xl bg-black hover:bg-slate-900 border border-slate-700 text-white font-bold text-sm flex items-center justify-center gap-2.5 shadow-lg transition active:scale-[0.98]"
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current shrink-0">
              <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
            </svg>
            <span>Continue with Apple</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onSignIn({
                provider: 'Guest',
                name: 'Hunter',
                email: 'Local Preview Account',
              })
            }
            className="w-full min-h-[44px] px-4 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 text-sky-300 font-semibold text-xs transition active:scale-[0.98]"
          >
            Continue as Guest (Save Locally)
          </button>
        </div>

        <p className="relative z-10 text-[10px] text-center text-slate-500">
          Your stats, streaks, and daily quests are saved automatically so you never lose your rank.
        </p>
      </div>
    </div>
  );
}

function VictoryPhotosSection({ photos, onAddPhoto, onDeletePhoto, cardBg, cardBorder }) {
  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      onAddPhoto({
        id: Date.now(),
        url: reader.result,
        date: getTodayString(),
      });
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className={`rounded-2xl border p-4 ${cardBg} ${cardBorder} space-y-3`}>
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-bold uppercase tracking-wider text-sky-400">Victory Photos</h3>
        <label className="px-3 py-1.5 rounded-lg bg-sky-500/20 border border-sky-400/40 text-sky-300 text-xs font-bold cursor-pointer flex items-center gap-1.5">
          <Camera className="w-3.5 h-3.5" />
          <span>Upload</span>
          <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
        </label>
      </div>
      {photos.length === 0 ? (
        <p className="text-xs text-slate-500 text-center py-4">
          Upload progress photos to track your real-life level up.
        </p>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          {photos.map((p) => (
            <div key={p.id} className="relative rounded-xl overflow-hidden border border-slate-800 aspect-square">
              <img src={p.url} alt="Victory" className="w-full h-full object-cover" />
              <button
                onClick={() => onDeletePhoto(p.id)}
                className="absolute top-1 right-1 p-1 rounded-full bg-black/70 text-red-300"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function AwakeningScreen({ onComplete, defaultName = 'Hunter' }) {
  const [name, setName] = useState(defaultName);
  const [gender, setGender] = useState('Male');
  const [heightCm, setHeightCm] = useState(172);
  const [currentWeight, setCurrentWeight] = useState(72);
  const [goalWeight, setGoalWeight] = useState(68);
  const [fitnessLevel, setFitnessLevel] = useState('Beginner');
  const [trainingStyle, setTrainingStyle] = useState('Weightlifting');
  const [workoutDays, setWorkoutDays] = useState(['Mon', 'Wed', 'Fri']);
  const [workoutTime, setWorkoutTime] = useState('18:00');
  const [calendarSync, setCalendarSync] = useState(true);

  const { ft, in: inches } = cmToFtIn(heightCm);

  const toggleDay = (day) => {
    setWorkoutDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (calendarSync && workoutDays.length > 0) {
      downloadWorkoutCalendarIcs(workoutDays, workoutTime, trainingStyle);
    }
    onComplete({
      name: name.trim() || 'Hunter',
      gender,
      heightCm: Number(heightCm),
      currentWeight: Number(currentWeight),
      goalWeight: Number(goalWeight),
      fitnessLevel,
      trainingStyle,
      workoutDays,
      workoutTime,
    });
  };

  return (
    <div className="min-h-screen w-full bg-[#060a14] text-white flex justify-center items-center p-4 font-sans">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md bg-[#0f172a]/95 border border-sky-500/30 rounded-3xl p-6 shadow-2xl space-y-4"
      >
        <div className="flex flex-col items-center text-center space-y-2">
          <AriseLogo size={56} />
          <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-sky-400">
            Player Awakening
          </div>
          <h1 className="text-xl font-extrabold">Configure Your Stats</h1>
        </div>

        <div className="space-y-3 text-sm">
          <div>
            <label className="text-xs text-slate-400">Hunter Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-[44px] mt-1 px-3 rounded-xl bg-[#070d1c] border border-slate-700 text-base text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-slate-400">Height (ft)</label>
              <input
                type="number"
                min="3"
                max="8"
                value={ft}
                onChange={(e) => setHeightCm(ftInToCm(e.target.value, inches))}
                className="w-full min-h-[44px] mt-1 px-3 rounded-xl bg-[#070d1c] border border-slate-700 text-base text-white"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400">Height (in)</label>
              <input
                type="number"
                min="0"
                max="11"
                value={inches}
                onChange={(e) => setHeightCm(ftInToCm(ft, e.target.value))}
                className="w-full min-h-[44px] mt-1 px-3 rounded-xl bg-[#070d1c] border border-slate-700 text-base text-white"
              />
            </div>
          </div>
          <p className="text-[11px] text-sky-300/90 -mt-1 font-mono">
            Synced: {heightCm} cm = {ft}&apos;{inches}&quot;
          </p>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-slate-400">Current Weight (kg)</label>
              <input
                type="number"
                value={currentWeight}
                onChange={(e) => setCurrentWeight(e.target.value)}
                className="w-full min-h-[44px] mt-1 px-3 rounded-xl bg-[#070d1c] border border-slate-700 text-base text-white"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400">Goal Weight (kg)</label>
              <input
                type="number"
                value={goalWeight}
                onChange={(e) => setGoalWeight(e.target.value)}
                className="w-full min-h-[44px] mt-1 px-3 rounded-xl bg-[#070d1c] border border-slate-700 text-base text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-slate-400">Fitness Level</label>
              <select
                value={fitnessLevel}
                onChange={(e) => setFitnessLevel(e.target.value)}
                className="w-full min-h-[44px] mt-1 px-3 rounded-xl bg-[#070d1c] border border-slate-700 text-base text-white"
              >
                <option>Beginner</option>
                <option>Intermediate</option>
                <option>Advanced</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-slate-400">Training Style</label>
              <select
                value={trainingStyle}
                onChange={(e) => setTrainingStyle(e.target.value)}
                className="w-full min-h-[44px] mt-1 px-3 rounded-xl bg-[#070d1c] border border-slate-700 text-base text-white"
              >
                {TRAINING_STYLES.map((style) => (
                  <option key={style} value={style}>
                    {style}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Workout Schedule & Calendar Access */}
          <div className="pt-1 space-y-2">
            <label className="text-xs text-slate-400 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-sky-400" />
              <span>Workout Days &amp; Reminder Time</span>
            </label>
            <div className="grid grid-cols-7 gap-1">
              {DAYS_OF_WEEK.map((day) => {
                const active = workoutDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    className={`min-h-[36px] rounded-lg text-[10px] font-bold border transition ${
                      active
                        ? 'bg-sky-500/25 border-sky-400 text-sky-200'
                        : 'bg-[#070d1c] border-slate-800 text-slate-500'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="time"
                value={workoutTime}
                onChange={(e) => setWorkoutTime(e.target.value)}
                className="flex-1 min-h-[42px] px-3 rounded-xl bg-[#070d1c] border border-slate-700 text-sm text-white"
              />
              <button
                type="button"
                onClick={() => setCalendarSync((prev) => !prev)}
                className={`px-3 min-h-[42px] rounded-xl text-[11px] font-bold border transition shrink-0 ${
                  calendarSync
                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                    : 'bg-slate-800 border-slate-700 text-slate-400'
                }`}
              >
                {calendarSync ? 'Calendar Sync: ON' : 'Calendar Sync: OFF'}
              </button>
            </div>
          </div>
        </div>

        <button
          type="submit"
          className="w-full min-h-[48px] rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm btn-tactile"
        >
          Complete Awakening
        </button>
      </form>
    </div>
  );
}

function ProfileEditor({
  profile,
  authUser,
  customAvatar,
  onUploadAvatar,
  onClearAvatar,
  onSignOut,
  onSave,
  notificationsEnabled,
  onToggleNotifications,
  onSimulateMissedDay,
  onResetAllData,
  cardBg,
  cardBorder,
}) {
  const [form, setForm] = useState({
    ...profile,
    workoutDays: profile.workoutDays || ['Mon', 'Wed', 'Fri'],
    workoutTime: profile.workoutTime || '18:00',
  });
  const { ft, in: inches } = cmToFtIn(form.heightCm);

  const toggleProfileDay = (day) => {
    setForm((prev) => {
      const current = prev.workoutDays || [];
      const next = current.includes(day)
        ? current.filter((d) => d !== day)
        : [...current, day];
      return { ...prev, workoutDays: next };
    });
  };

  const handleAvatarFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => onUploadAvatar(reader.result);
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-4">
      {/* Custom Avatar Uploader */}
      <div className={`rounded-2xl border p-4 ${cardBg} ${cardBorder} flex items-center justify-between gap-3`}>
        <div className="flex items-center gap-3 min-w-0">
          <AriseLogo size={48} customSrc={customAvatar} />
          <div className="min-w-0">
            <div className="text-xs font-bold text-white">App Avatar</div>
            <div className="text-[10px] text-slate-400">Upload your own image</div>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <label className="px-3 py-1.5 rounded-lg bg-sky-500/20 border border-sky-400/40 text-sky-300 text-xs font-bold cursor-pointer">
            Upload
            <input type="file" accept="image/*" onChange={handleAvatarFile} className="hidden" />
          </label>
          {customAvatar && (
            <button
              type="button"
              onClick={onClearAvatar}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs font-bold"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Physical Stats Editor */}
      <div className={`rounded-2xl border p-4 ${cardBg} ${cardBorder} space-y-3`}>
        <h3 className="text-xs font-bold uppercase tracking-wider text-sky-400">Hunter Stats</h3>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <label className="text-xs text-slate-400">Height (cm)</label>
            <input
              type="number"
              value={form.heightCm}
              onChange={(e) => setForm({ ...form, heightCm: Number(e.target.value) })}
              className="w-full min-h-[44px] mt-1 px-3 rounded-xl bg-[#070d1c] border border-slate-700 text-base text-white"
            />
          </div>
          <div>
            <label className="text-xs text-slate-400">Gender</label>
            <select
              value={form.gender}
              onChange={(e) => setForm({ ...form, gender: e.target.value })}
              className="w-full min-h-[44px] mt-1 px-3 rounded-xl bg-[#070d1c] border border-slate-700 text-base text-white"
            >
              <option>Male</option>
              <option>Female</option>
              <option>Other</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-400">Height (ft)</label>
            <input
              type="number"
              min="3"
              max="8"
              value={ft}
              onChange={(e) => setForm({ ...form, heightCm: ftInToCm(e.target.value, inches) })}
              className="w-full min-h-[44px] mt-1 px-3 rounded-xl bg-[#070d1c] border border-slate-700 text-base text-white"
            />
          </div>
          <div>
            <label className="text-xs text-slate-400">Height (in)</label>
            <input
              type="number"
              min="0"
              max="11"
              value={inches}
              onChange={(e) => setForm({ ...form, heightCm: ftInToCm(ft, e.target.value) })}
              className="w-full min-h-[44px] mt-1 px-3 rounded-xl bg-[#070d1c] border border-slate-700 text-base text-white"
            />
          </div>
          <div className="col-span-2 text-[11px] text-sky-300/90 font-mono -mt-1">
            Synced: {form.heightCm} cm = {ft}&apos;{inches}&quot;
          </div>
          <div>
            <label className="text-xs text-slate-400">Current Weight (kg)</label>
            <input
              type="number"
              value={form.currentWeight}
              onChange={(e) => setForm({ ...form, currentWeight: Number(e.target.value) })}
              className="w-full min-h-[44px] mt-1 px-3 rounded-xl bg-[#070d1c] border border-slate-700 text-base text-white"
            />
          </div>
          <div>
            <label className="text-xs text-slate-400">Goal Weight (kg)</label>
            <input
              type="number"
              value={form.goalWeight}
              onChange={(e) => setForm({ ...form, goalWeight: Number(e.target.value) })}
              className="w-full min-h-[44px] mt-1 px-3 rounded-xl bg-[#070d1c] border border-slate-700 text-base text-white"
            />
          </div>
          <div>
            <label className="text-xs text-slate-400">Fitness Level</label>
            <select
              value={form.fitnessLevel}
              onChange={(e) => setForm({ ...form, fitnessLevel: e.target.value })}
              className="w-full min-h-[44px] mt-1 px-3 rounded-xl bg-[#070d1c] border border-slate-700 text-base text-white"
            >
              <option>Beginner</option>
              <option>Intermediate</option>
              <option>Advanced</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-400">Training Style</label>
            <select
              value={form.trainingStyle}
              onChange={(e) => setForm({ ...form, trainingStyle: e.target.value })}
              className="w-full min-h-[44px] mt-1 px-3 rounded-xl bg-[#070d1c] border border-slate-700 text-base text-white"
            >
              {TRAINING_STYLES.map((style) => (
                <option key={style} value={style}>
                  {style}
                </option>
              ))}
            </select>
          </div>
        </div>
        <button
          onClick={() => onSave(form)}
          className="w-full min-h-[44px] rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm btn-tactile"
        >
          Save &amp; Recalculate Daily Quests
        </button>
      </div>

      {/* Workout Schedule & Calendar Reminders */}
      <div className={`rounded-2xl border p-4 ${cardBg} ${cardBorder} space-y-3`}>
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-sky-400" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-sky-400">
            Workout Schedule &amp; Calendar
          </h3>
        </div>
        <div className="grid grid-cols-7 gap-1">
          {DAYS_OF_WEEK.map((day) => {
            const active = (form.workoutDays || []).includes(day);
            return (
              <button
                key={day}
                type="button"
                onClick={() => toggleProfileDay(day)}
                className={`min-h-[36px] rounded-lg text-[10px] font-bold border transition ${
                  active
                    ? 'bg-sky-500/25 border-sky-400 text-sky-200'
                    : 'bg-[#070d1c] border-slate-800 text-slate-500'
                }`}
              >
                {day}
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2">
          <input
            type="time"
            value={form.workoutTime}
            onChange={(e) => setForm({ ...form, workoutTime: e.target.value })}
            className="flex-1 min-h-[42px] px-3 rounded-xl bg-[#070d1c] border border-slate-700 text-sm text-white"
          />
          <button
            type="button"
            onClick={() =>
              downloadWorkoutCalendarIcs(form.workoutDays, form.workoutTime, form.trainingStyle)
            }
            className="px-3 min-h-[42px] rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-300 text-xs font-bold shrink-0"
          >
            Add to Calendar
          </button>
        </div>
        <p className="text-[10px] text-slate-400">
          Downloads a recurring <span className="font-mono">.ics</span> reminder file for Apple Calendar, Google Calendar, or Outlook.
        </p>
      </div>

      {/* Notifications */}
      <div className={`rounded-2xl border p-4 ${cardBg} border-slate-800 flex items-center justify-between`}>
        <div className="flex items-center gap-2.5">
          <Bell className="w-4 h-4 text-sky-400" />
          <div>
            <div className="text-xs font-bold text-white">Daily Quest Warning (10:00 PM)</div>
            <div className="text-[10px] text-slate-400">Alerts 2 hours before midnight reset</div>
          </div>
        </div>
        <button
          onClick={onToggleNotifications}
          className={`px-3 py-1.5 rounded-full text-xs font-bold ${
            notificationsEnabled ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-400'
          }`}
        >
          {notificationsEnabled ? 'ON' : 'OFF'}
        </button>
      </div>

      {/* Testing & Data */}
      <div className={`rounded-2xl border p-4 ${cardBg} border-slate-800 space-y-2`}>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Account &amp; Testing</h3>
        {authUser && (
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#080f1f] border border-slate-800 text-xs">
            <div className="min-w-0">
              <div className="text-slate-200 font-semibold truncate">{authUser.provider} Account</div>
              <div className="text-[10px] text-slate-400 truncate">{authUser.email}</div>
            </div>
            <button
              onClick={onSignOut}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-[11px] shrink-0 flex items-center gap-1"
            >
              <LogOut className="w-3 h-3" />
              <span>Sign Out</span>
            </button>
          </div>
        )}
        <button
          onClick={onSimulateMissedDay}
          className="w-full min-h-[44px] rounded-xl bg-red-500/20 hover:bg-red-500/30 border border-red-500/40 text-red-300 font-bold text-xs btn-tactile"
        >
          Simulate Missed Day (Test Penalty Zone)
        </button>
        <button
          onClick={onResetAllData}
          className="w-full min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs flex items-center justify-center gap-1.5 btn-tactile"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset All Local Data</span>
        </button>
      </div>
    </div>
  );
}
