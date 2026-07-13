import {
  Challenge,
  DailyChallenge,
  CompletedChallenge,
  PointsAward,
  StreakRecord,
  UserProfile,
  AchievementRecord,
  Friend,
  UserPreferences,
} from '../types';

export interface IChallengeRepository {
  getToday(uid: string, date: string): Promise<Challenge | null>;
  assign(uid: string, date: string, challenge: Challenge): Promise<void>;
  complete(uid: string, date: string, challengeId: string, completedAt: string): Promise<void>;
  getRecentIds(uid: string, date: string, days: number): Promise<Set<string>>;
}

export interface ICompletionRepository {
  save(entry: CompletedChallenge): Promise<void>;
  getToday(uid: string, date: string): Promise<CompletedChallenge | null>;
  getWeek(uid: string, fromDate: string): Promise<CompletedChallenge[]>;
  getAll(uid: string): Promise<CompletedChallenge[]>;
}

export interface IStreakRepository {
  get(uid: string): Promise<StreakRecord | null>;
  update(record: StreakRecord): Promise<void>;
}

export interface IUserRepository {
  getProfile(uid: string): Promise<UserProfile | null>;
  updateProfile(uid: string, data: Partial<UserProfile>): Promise<void>;
  incrementPoints(uid: string, points: number): Promise<void>;
  incrementCompleted(uid: string): Promise<void>;
}

export interface IAchievementRepository {
  get(uid: string): Promise<AchievementRecord>;
  save(record: AchievementRecord): Promise<void>;
}

export interface IFriendRepository {
  getCode(uid: string): Promise<string | null>;
  saveCode(code: string, uid: string): Promise<string>;
  addFriend(myUid: string, friendUid: string, displayName: string): Promise<void>;
  removeFriend(myUid: string, friendUid: string): Promise<void>;
  getFriends(uid: string): Promise<Friend[]>;
  resolveCode(code: string): Promise<string | null>;
}

export interface IEngineRepository {
  getStreakRecord: IStreakRepository['get'];
  getPreferences(uid: string): Promise<UserPreferences | null>;
  getAllCompletions: ICompletionRepository['getAll'];
}
