import eslint from '@eslint/js';
import typescript from 'typescript-eslint';
import angular from 'angular-eslint';
import ngrx from '@ngrx/eslint-plugin';
import rxjs from 'eslint-plugin-rxjs-x';
export default typescript.config(
  {
    files: ['src/**/*.ts'],
    extends: [
      eslint.configs.recommended,
      ...typescript.configs.recommended,
      ...angular.configs.tsRecommended,
    ],
    processor: angular.processInlineTemplates,
    plugins: { '@ngrx': ngrx, 'rxjs-x': rxjs },
    languageOptions: {
      parserOptions: { project: ['./tsconfig.app.json', './tsconfig.spec.json'] },
    },
    rules: {
      '@angular-eslint/prefer-inject': 'off',
      '@angular-eslint/prefer-on-push-component-change-detection': 'error',
      '@ngrx/no-store-subscription': 'error',
      'rxjs-x/no-nested-subscribe': 'error',
      'no-restricted-syntax': [
        'error',
        {
          selector: 'CallExpression[callee.name="inject"]',
          message: 'Use constructor injection with explicit @Inject and dependencyNames.',
        },
      ],
    },
  },
  {
    files: ['src/**/*.html'],
    extends: [...angular.configs.templateRecommended, ...angular.configs.templateAccessibility],
  },
);
