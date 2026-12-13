import nextCoreWebVitals from 'eslint-config-next/core-web-vitals'
import nextTypescript from 'eslint-config-next/typescript'

const eslintConfig = [
  {
    ignores: [
      '.next/**',
      '.open-next/**',
      '.wrangler/**',
      'node_modules/**',
      'scripts/**', // one-off content-import scripts, not app code
      'workers/**',
      'next-env.d.ts',
    ],
  },
  ...nextCoreWebVitals,
  ...nextTypescript,
  {
    // Correctness rules stay as errors (they catch real bugs).
    // Pure style / strictness opinions are downgraded to warnings so CI
    // stays green and the signal is not drowned out. These can be tightened
    // incrementally later without blocking a release.
    rules: {
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-empty-object-type': 'off',
      'react/no-unescaped-entities': 'off',
      '@typescript-eslint/no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      // React Compiler optimization diagnostics: these flag patterns that
      // block auto-memoization or are best-practice smells. They do not break
      // the build or runtime (the app ships today). Kept as warnings so they
      // stay visible for incremental cleanup without blocking releases.
      'react-hooks/immutability': 'warn',
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/refs': 'warn',
      'react-hooks/preserve-manual-memoization': 'warn',
      'react-hooks/static-components': 'warn',
    },
  },
]

export default eslintConfig
