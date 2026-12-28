import js from '@eslint/js'
import tseslint from 'typescript-eslint'
export default tseslint.config(js.configs.recommended, ...tseslint.configs.recommended, { ignores: ['dist/**'], linterOptions: { noInlineConfig: true, reportUnusedDisableDirectives: 'error' }, rules: { '@typescript-eslint/no-explicit-any': 'error', '@typescript-eslint/ban-ts-comment': 'error', '@typescript-eslint/no-namespace': 'off' } })
