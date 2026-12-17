import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'uplift-main/**/*'],
  },
  firebaseRulesPlugin.configs['flat/recommended'],
];
