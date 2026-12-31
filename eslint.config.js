const { antfu } = require('@antfu/eslint-config')

/** @type {typeof antfu} */
module.exports = antfu(
  {
    // The code of others stays as it is, so that it can be compared with the original
    ignores: [
      '.github/npm-version-script-esm.js',
      'src/**',
      'test/original/**',
    ],
    jsx: false,
    rules: {
      'curly': ['error', 'multi-line'],
      'new-cap': 'off',
      'no-undef': 'error',
      'perfectionist/sort-exports': 'error',
      'perfectionist/sort-imports': [
        'error',
        {
          groups: [
            ['type-builtin', 'type-external', 'type-internal'],
            ['type-parent', 'type-sibling', 'type-index'],
            'builtin',
            'external',
            'internal',
            ['parent', 'sibling', 'index'],
            'side-effect',
            'unknown',
          ],
          order: 'asc',
          type: 'natural',
          newlinesBetween: 1,
        },
      ],
      'perfectionist/sort-named-exports': 'error',
      'perfectionist/sort-named-imports': 'error',
      'quotes': ['error', 'single'],
      'sort-imports': 0,
      'style/brace-style': [
        'error',
        '1tbs',
        { allowSingleLine: true },
      ],
      'style/quote-props': ['error', 'consistent-as-needed'],
      'test/no-focused-tests': 'error',
      'unused-imports/no-unused-vars': [
        'error',
        { caughtErrors: 'none' },
      ],
    },
    typescript: false,
  },
  {
    files: ['**/*.md'],
    rules: {
      'perfectionist/sort-exports': 'off',
      'perfectionist/sort-imports': 'off',
      'perfectionist/sort-named-exports': 'off',
      'perfectionist/sort-named-imports': 'off',
    },
  },
)
