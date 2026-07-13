import { isDemoUid, isFirebaseConfigured } from '../services/demoMode';
import { IChallengeRepository, ICompletionRepository, IStreakRepository, IUserRepository, IAchievementRepository, IFriendRepository } from './interfaces';
import {
  FirestoreChallengeRepository,
  FirestoreCompletionRepository,
  DemoChallengeRepository,
  DemoCompletionRepository,
} from './FirestoreChallengeRepository';
import { FirestoreStreakRepository, DemoStreakRepository } from './FirestoreStreakRepository';
import { FirestoreUserRepository, DemoUserRepository } from './FirestoreUserRepository';
import { FirestoreAchievementRepository, DemoAchievementRepository } from './FirestoreAchievementRepository';
import { FirestoreFriendRepository, DemoFriendRepository } from './FirestoreFriendRepository';

export interface Repositories {
  challenges: IChallengeRepository;
  completions: ICompletionRepository;
  streaks: IStreakRepository;
  users: IUserRepository;
  achievements: IAchievementRepository;
  friends: IFriendRepository;
}

class ServiceLocator {
  private repos: Repositories | null = null;

  get(uid?: string | null): Repositories {
    if (this.repos) return this.repos;

    const isDemo = isDemoUid(uid) || !isFirebaseConfigured();

    this.repos = {
      challenges: isDemo ? new DemoChallengeRepository() : new FirestoreChallengeRepository(),
      completions: isDemo ? new DemoCompletionRepository() : new FirestoreCompletionRepository(),
      streaks: isDemo ? new DemoStreakRepository() : new FirestoreStreakRepository(),
      users: isDemo ? new DemoUserRepository() : new FirestoreUserRepository(),
      achievements: isDemo ? new DemoAchievementRepository() : new FirestoreAchievementRepository(),
      friends: isDemo ? new DemoFriendRepository() : new FirestoreFriendRepository(),
    };

    return this.repos;
  }

  reset(): void {
    this.repos = null;
  }
}

export const serviceLocator = new ServiceLocator();
