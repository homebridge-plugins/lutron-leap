const { antfu } = require('@antfu/eslint-config')

module.exports = antfu({
  // The code of others stays as it is, so that it can be compared with the original
  ignores: [
    'src/**',
    'test/original/**',
  ],
  typescript: false,
})
