import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist/**', 'node_modules/**', 'artifacts/**', 'docs/SOURCE_REFERENCE.md'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['tests/*.mjs', 'scripts/*.mjs'],
    languageOptions: {
      globals: {
        console: 'readonly',
        process: 'readonly',
        document: 'readonly',
        window: 'readonly',
        Event: 'readonly',
      },
    },
  },
);
