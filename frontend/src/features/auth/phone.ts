export function localPhone(input: string): string {
  const clean = input.replace(/[ .-]/g, '');
  return clean.startsWith('+223') ? clean.slice(4) : clean.startsWith('00223') ? clean.slice(5) : clean;
}
export function validPhone(input: string): boolean { return /^[0-9]{8}$/.test(localPhone(input)); }
