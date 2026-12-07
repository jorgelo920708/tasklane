import en from './en.json';

export type TranslationParameters = Readonly<Record<string, string | number>>;

export function translate(key: string, parameters: TranslationParameters = {}): string {
  let value: unknown = en;

  for (const segment of key.split('.')) {
    if (typeof value !== 'object' || value === null || !Object.hasOwn(value, segment)) {
      return key;
    }
    value = (value as Record<string, unknown>)[segment];
  }

  if (typeof value !== 'string') {
    return key;
  }

  return value.replace(/\{(\w+)\}/g, (placeholder, name: string) =>
    Object.hasOwn(parameters, name) ? String(parameters[name]) : placeholder,
  );
}
