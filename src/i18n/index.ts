import { Platform, NativeModules } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const LANGUAGE_KEY = 'tinywins-language';

const getDeviceLanguage = (): string => {
  if (Platform.OS === 'web') {
    return navigator.language?.split('-')[0] ?? 'en';
  }
  return NativeModules?.SettingsManager?.settings?.AppleLocale
    ?.split('_')[0]
    ?? NativeModules?.I18nManager?.localeIdentifier?.split('_')[0]
    ?? 'en';
};

const resources: Record<string, Record<string, Record<string, unknown>>> = {
  en: {
    home: { title: 'Today\'s challenge', empty: 'No challenge today' },
    challenge: { complete: 'Done!', swap: 'Swap', note: 'Add a note...' },
    streak: { days: 'day streak', best: 'Best: {count} days' },
    progress: { title: 'Progress', week: 'This week', achievements: 'Achievements' },
    profile: { title: 'Profile', signOut: 'Sign out', export: 'Export my data', delete: 'Delete account' },
    coach: { title: 'Coach', input: 'Ask your coach...' },
    friends: { title: 'Friends', addFriend: 'Add friend', yourCode: 'Your code' },
    chapter: { title: 'Life Chapters', start: 'Start chapter', active: 'In progress' },
    common: { loading: 'Loading...', error: 'Something went wrong', retry: 'Try again', empty: 'Nothing here yet' },
  },
  es: {
    home: { title: 'Desafío de hoy', empty: 'No hay desafío hoy' },
    challenge: { complete: '¡Hecho!', swap: 'Cambiar', note: 'Añade una nota...' },
    streak: { days: 'días de racha', best: 'Mejor: {count} días' },
    progress: { title: 'Progreso', week: 'Esta semana', achievements: 'Logros' },
    profile: { title: 'Perfil', signOut: 'Cerrar sesión', export: 'Exportar mis datos', delete: 'Eliminar cuenta' },
    coach: { title: 'Entrenador', input: 'Pregunta a tu entrenador...' },
    friends: { title: 'Amigos', addFriend: 'Añadir amigo', yourCode: 'Tu código' },
    chapter: { title: 'Capítulos de vida', start: 'Iniciar capítulo', active: 'En progreso' },
    common: { loading: 'Cargando...', error: 'Algo salió mal', retry: 'Intentar de nuevo', empty: 'No hay nada aquí' },
  },
  fr: {
    home: { title: 'Défi du jour', empty: 'Pas de défi aujourd\'hui' },
    challenge: { complete: 'Fait !', swap: 'Changer', note: 'Ajouter une note...' },
    streak: { days: 'jours de série', best: 'Meilleur : {count} jours' },
    progress: { title: 'Progrès', week: 'Cette semaine', achievements: 'Réalisations' },
    profile: { title: 'Profil', signOut: 'Se déconnecter', export: 'Exporter mes données', delete: 'Supprimer le compte' },
    coach: { title: 'Coach', input: 'Demandez à votre coach...' },
    friends: { title: 'Amis', addFriend: 'Ajouter un ami', yourCode: 'Votre code' },
    chapter: { title: 'Chapitres de vie', start: 'Commencer le chapitre', active: 'En cours' },
    common: { loading: 'Chargement...', error: 'Quelque chose s\'est mal passé', retry: 'Réessayer', empty: 'Rien ici pour l\'instant' },
  },
  ja: {
    home: { title: '今日のチャレンジ', empty: '今日のチャレンジはありません' },
    challenge: { complete: '完了！', swap: '交換', note: 'メモを追加...' },
    streak: { days: '日連続記録', best: '最高: {count}日' },
    progress: { title: '進捗', week: '今週', achievements: '実績' },
    profile: { title: 'プロフィール', signOut: 'ログアウト', export: 'データをエクスポート', delete: 'アカウントを削除' },
    coach: { title: 'コーチ', input: 'コーチに質問...' },
    friends: { title: '友達', addFriend: '友達を追加', yourCode: 'あなたのコード' },
    chapter: { title: 'ライフチャプター', start: 'チャプターを開始', active: '進行中' },
    common: { loading: '読み込み中...', error: 'エラーが発生しました', retry: '再試行', empty: 'まだ何もありません' },
  },
};

type I18nKey = keyof typeof resources.en;

let currentLang = 'en';
let listeners: Array<() => void> = [];

const notify = () => listeners.forEach(l => l());

const flattenResource = (lang: string): Record<string, string> => {
  const res = resources[lang] ?? resources.en;
  const flat: Record<string, string> = {};
  const walk = (obj: Record<string, unknown>, prefix = '') => {
    for (const [key, val] of Object.entries(obj)) {
      const path = prefix ? `${prefix}.${key}` : key;
      if (typeof val === 'string') flat[path] = val;
      else walk(val as Record<string, unknown>, path);
    }
  };
  walk(res as unknown as Record<string, unknown>);
  return flat;
};

let flatCache = flattenResource('en');

export const t = (key: string, params?: Record<string, string | number>): string => {
  let val = flatCache[key] ?? key;
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      val = val.replace(`{${k}}`, String(v));
    }
  }
  return val;
};

export const changeLanguage = async (lang: string): Promise<void> => {
  if (!resources[lang]) return;
  currentLang = lang;
  flatCache = flattenResource(lang);
  await AsyncStorage.setItem(LANGUAGE_KEY, lang);
  notify();
};

export const getCurrentLanguage = (): string => currentLang;

export const loadLanguage = async (): Promise<void> => {
  try {
    const stored = await AsyncStorage.getItem(LANGUAGE_KEY);
    if (stored && resources[stored]) {
      currentLang = stored;
      flatCache = flattenResource(stored);
      return;
    }
  } catch {}

  const deviceLang = getDeviceLanguage();
  if (resources[deviceLang]) {
    currentLang = deviceLang;
    flatCache = flattenResource(deviceLang);
  }
};

export const subscribeToLanguageChanges = (cb: () => void): (() => void) => {
  listeners.push(cb);
  return () => { listeners = listeners.filter(l => l !== cb); };
};
