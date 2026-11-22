import { Platform, NativeModules } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { assertWritable, getAppStorage } from '../services/publicDemo';

const LANGUAGE_KEY = 'tinywins-language';

const getDeviceLanguage = (): string => {
  if (Platform.OS === 'web') {
    return navigator.language?.split('-')[0] ?? 'en';
  }
  return (
    NativeModules?.SettingsManager?.settings?.AppleLocale?.split('_')[0] ??
    NativeModules?.I18nManager?.localeIdentifier?.split('_')[0] ??
    'en'
  );
};

const resources: Record<string, Record<string, Record<string, unknown>>> = {
  en: {
    home: { title: "Today's challenge", empty: 'No challenge today' },
    challenge: { complete: 'Done!', swap: 'Swap', note: 'Add a note...' },
    streak: { days: 'day streak', best: 'Best: {count} days' },
    progress: {
      title: 'Progress',
      week: 'This week',
      achievements: 'Achievements',
      insights: 'Insights',
      calendar: 'Calendar',
      narrative: 'Weekly narrative',
      history: '14-week history',
      streak: 'Streak',
      categories: 'Category consistency',
      recent: 'Recent history',
    },
    profile: {
      title: 'Profile',
      signOut: 'Sign out',
      export: 'Export my data',
      delete: 'Delete account',
      language: 'Language',
    },
    coach: { title: 'Coach', input: 'Ask your coach...' },
    friends: {
      title: 'Friends',
      addFriend: 'Add a friend',
      yourCode: 'Your friend code',
      share: 'Share my code',
      codeHint: 'Friends use this to connect with you.',
      enterCode: 'Enter code',
      empty: 'No friends yet. Share your code or add someone to cheer each other on.',
    },
    chapter: {
      title: 'Life Chapters',
      start: 'Start chapter',
      restart: 'Start again',
      active: 'In progress',
      choose: 'Choose a chapter',
      switch: 'Switch to another',
    },
    common: {
      loading: 'Loading...',
      error: 'Something went wrong',
      retry: 'Try again',
      empty: 'Nothing here yet',
      done: 'done',
      clear: 'Clear',
      save: 'Save',
      add: 'Add',
    },
  },
  es: {
    home: { title: 'Desafío de hoy', empty: 'No hay desafío hoy' },
    challenge: { complete: '¡Hecho!', swap: 'Cambiar', note: 'Añade una nota...' },
    streak: { days: 'días de racha', best: 'Mejor: {count} días' },
    progress: {
      title: 'Progreso',
      week: 'Esta semana',
      achievements: 'Logros',
      insights: 'Perspectivas',
      calendar: 'Calendario',
      narrative: 'Resumen semanal',
      history: 'Historial de 14 semanas',
      streak: 'Racha',
      categories: 'Consistencia de categorías',
      recent: 'Historial reciente',
    },
    profile: {
      title: 'Perfil',
      signOut: 'Cerrar sesión',
      export: 'Exportar mis datos',
      delete: 'Eliminar cuenta',
      language: 'Idioma',
    },
    coach: { title: 'Entrenador', input: 'Pregunta a tu entrenador...' },
    friends: {
      title: 'Amigos',
      addFriend: 'Añadir un amigo',
      yourCode: 'Tu código de amigo',
      share: 'Compartir mi código',
      codeHint: 'Los amigos usan esto para conectarse contigo.',
      enterCode: 'Introducir código',
      empty: 'Aún no tienes amigos. Comparte tu código o añade a alguien para animaros mutuamente.',
    },
    chapter: {
      title: 'Capítulos de vida',
      start: 'Iniciar capítulo',
      restart: 'Empezar de nuevo',
      active: 'En progreso',
      choose: 'Elige un capítulo',
      switch: 'Cambiar a otro',
    },
    common: {
      loading: 'Cargando...',
      error: 'Algo salió mal',
      retry: 'Intentar de nuevo',
      empty: 'No hay nada aquí',
      done: 'hecho',
      clear: 'Borrar',
      save: 'Guardar',
      add: 'Añadir',
    },
  },
  fr: {
    home: { title: 'Défi du jour', empty: "Pas de défi aujourd'hui" },
    challenge: { complete: 'Fait !', swap: 'Changer', note: 'Ajouter une note...' },
    streak: { days: 'jours de série', best: 'Meilleur : {count} jours' },
    progress: {
      title: 'Progrès',
      week: 'Cette semaine',
      achievements: 'Réalisations',
      insights: 'Aperçus',
      calendar: 'Calendrier',
      narrative: 'Récit hebdomadaire',
      history: 'Historique 14 semaines',
      streak: 'Série',
      categories: 'Cohérence des catégories',
      recent: 'Historique récent',
    },
    profile: {
      title: 'Profil',
      signOut: 'Se déconnecter',
      export: 'Exporter mes données',
      delete: 'Supprimer le compte',
      language: 'Langue',
    },
    coach: { title: 'Coach', input: 'Demandez à votre coach...' },
    friends: {
      title: 'Amis',
      addFriend: 'Ajouter un ami',
      yourCode: "Votre code d'ami",
      share: 'Partager mon code',
      codeHint: 'Les amis utilisent ceci pour se connecter à vous.',
      enterCode: 'Entrer le code',
      empty:
        "Pas encore d'amis. Partagez votre code ou ajoutez quelqu'un pour vous encourager mutuellement.",
    },
    chapter: {
      title: 'Chapitres de vie',
      start: 'Commencer le chapitre',
      restart: 'Recommencer',
      active: 'En cours',
      choose: 'Choisir un chapitre',
      switch: 'Passer à un autre',
    },
    common: {
      loading: 'Chargement...',
      error: "Quelque chose s'est mal passé",
      retry: 'Réessayer',
      empty: "Rien ici pour l'instant",
      done: 'terminé',
      clear: 'Effacer',
      save: 'Enregistrer',
      add: 'Ajouter',
    },
  },
  ja: {
    home: { title: '今日のチャレンジ', empty: '今日のチャレンジはありません' },
    challenge: { complete: '完了！', swap: '交換', note: 'メモを追加...' },
    streak: { days: '日連続記録', best: '最高: {count}日' },
    progress: {
      title: '進捗',
      week: '今週',
      achievements: '実績',
      insights: 'インサイト',
      calendar: 'カレンダー',
      narrative: '週間ナラティブ',
      history: '14週間の履歴',
      streak: '連続記録',
      categories: 'カテゴリの一貫性',
      recent: '最近の履歴',
    },
    profile: {
      title: 'プロフィール',
      signOut: 'ログアウト',
      export: 'データをエクスポート',
      delete: 'アカウントを削除',
      language: '言語',
    },
    coach: { title: 'コーチ', input: 'コーチに質問...' },
    friends: {
      title: '友達',
      addFriend: '友達を追加',
      yourCode: 'あなたのフレンドコード',
      share: 'コードを共有',
      codeHint: '友達がこのコードを使ってあなたと接続します。',
      enterCode: 'コードを入力',
      empty: 'まだ友達はいません。コードを共有するか、誰かを追加してお互いに応援しましょう。',
    },
    chapter: {
      title: 'ライフチャプター',
      start: 'チャプターを開始',
      restart: 'もう一度開始',
      active: '進行中',
      choose: 'チャプターを選ぶ',
      switch: '別のチャプターに切り替え',
    },
    common: {
      loading: '読み込み中...',
      error: 'エラーが発生しました',
      retry: '再試行',
      empty: 'まだ何もありません',
      done: '完了',
      clear: 'クリア',
      save: '保存',
      add: '追加',
    },
  },
};

type I18nKey = keyof typeof resources.en;

let currentLang = 'en';
let listeners: Array<() => void> = [];

const notify = () => listeners.forEach((l) => l());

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
  assertWritable('changeLanguage');
  if (!resources[lang]) return;
  currentLang = lang;
  flatCache = flattenResource(lang);
  await getAppStorage().setItem(LANGUAGE_KEY, lang);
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
  } catch {
    /* storage unavailable — fall back to device language below */
  }

  const deviceLang = getDeviceLanguage();
  if (resources[deviceLang]) {
    currentLang = deviceLang;
    flatCache = flattenResource(deviceLang);
  }
};

export const subscribeToLanguageChanges = (cb: () => void): (() => void) => {
  listeners.push(cb);
  return () => {
    listeners = listeners.filter((l) => l !== cb);
  };
};
