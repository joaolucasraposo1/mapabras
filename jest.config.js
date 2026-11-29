module.exports = {
  preset: 'jest-expo',
  testMatch: ['<rootDir>/tests/**/*.test.ts'],
  moduleNameMapper: {
    '^expo-crypto$': '<rootDir>/tests/helpers/expoCryptoMock.ts',
  },
};
