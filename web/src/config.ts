export const Config = {
  // Yoruba waits for a native speaker to record the words. Set to false to switch it back on.
  YORUBA_ON_HOLD: true as boolean,

  SSR_MIN: 100,
  SSR_MAX: 2000,
  SSR_START: 1100,
  SSR_WORD_PROXIMITY: 300,
  SSR_WORD_PROXIMITY_WIDE: 500,
  SSR_CORRECT_MULTIPLIER: 1.2,
  SSR_INCORRECT_MULTIPLIER: 0.5,

  PLACEMENT_WORDS: 8,
  PLACEMENT_K_FACTOR: 160,

  WORDS_PER_ROUND: 5,
  TIME_PER_WORD_SEC: 45,
  STARTER_COINS: 100,
  BASE_COINS_FLOOR: 5,
  BASE_COINS_SKILL_STEP: 200,
  HINT_PRICE_MIN: 3,
  HINT_PRICE_FACTOR: 0.6,
  REFILL_PRICE_FACTOR: 8,
  REFILL_MAX_PER_DAY: 2,
  REFILL_MAX_ENERGY: 1,
  REPEAT_WORD_FACTOR: 0.25,
  HINTED_FACTOR: 0.5,
  DAILY_COIN_CAP: 600,
  DAILY_XP_CAP: 1200,
  OVER_CAP_FACTOR: 0.25,
  GRADUATION_FAIL_COOLDOWN_MS: 24 * 60 * 60 * 1000,
  WORD_HISTORY_CAP: 500,
  MISSED_WORDS_CAP: 50,
  HINTS_PER_ROUND: 2,

  ENERGY_CAP: 5,
  ENERGY_REFILL_INTERVAL_MS: 15 * 60 * 1000,

  GRADUATION_WORD_THRESHOLD: 50,
  GRADUATION_PASS_PERCENT: 0.75,
  GRADUATION_EXAM_WORDS: 20,
  GRADUATION_XP_BONUS: 1000,
  GRADUATION_COIN_BONUS: 400,

  XP_TITLES: [
    { name: 'Recruit', minXP: 0 },
    { name: 'Cadet', minXP: 2500 },
    { name: 'Scholar', minXP: 8000 },
    { name: 'Word Sage', minXP: 20000 },
    { name: "VC's List", minXP: 40000 },
  ],

  // Rank = skill band. Not the XP title.
  RANKS: [
    { name: 'Fresher', minSkill: 100 },
    { name: 'Apprentice', minSkill: 300 },
    { name: 'Explorer', minSkill: 600 },
    { name: 'Speller', minSkill: 900 },
    { name: 'Wordsmith', minSkill: 1200 },
    { name: 'Linguist', minSkill: 1500 },
    { name: 'Grandmaster', minSkill: 1800 },
  ],

  // Highest threshold first: the first match wins.
  STREAK_MULTIPLIERS: [
    { minStreak: 10, multiplier: 1.5 },
    { minStreak: 5, multiplier: 1.25 },
    { minStreak: 3, multiplier: 1.1 },
  ],
  DAILY_CHALLENGE_MULTIPLIER: 1.5,
  REWARD_MULTIPLIER_CAP: 2.0,

  STORAGE_KEYS: {
    PROFILE: 'sabispell:profile',
    SETTINGS: 'sabispell:settings',
    STARTER: 'sabispell:starter-granted',
  },
} as const;
