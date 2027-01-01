export const sanitizeFriendCode = (code: string): string => {
  return code
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
};

export const sanitizeDisplayName = (name: string): string => {
  return name.trim().replace(/[<>]/g, '').slice(0, 50);
};
