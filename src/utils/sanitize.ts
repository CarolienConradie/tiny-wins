const STRIP_SCRIPT_TAG = /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi;
const STRIP_TAGS = /<[^>]*>/g;
const MULTI_SPACE = /\s{2,}/g;

export const sanitizeText = (input: string): string => {
  return input
    .replace(STRIP_SCRIPT_TAG, '')
    .replace(STRIP_TAGS, '')
    .replace(MULTI_SPACE, ' ')
    .trim();
};

export const sanitizeFriendCode = (code: string): string => {
  return code
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
};

export const sanitizeDisplayName = (name: string): string => {
  return name
    .trim()
    .replace(/[<>]/g, '')
    .slice(0, 50);
};
