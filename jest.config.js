module.exports = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: '.',
  testRegex: '.*\\.spec\\.ts$',
  transform: {
    '^.+\\.(t|j)s$': 'ts-jest',
  },
  collectCoverageFrom: ['**/*.(t|j)s'],
  coverageDirectory: './coverage',
  testEnvironment: 'node',
  moduleNameMapper: {
    '^@flash-reserve/shared-types$': '<rootDir>/packages/shared-types/src',
    '^@flash-reserve/lua-scripts$': '<rootDir>/packages/lua-scripts/src',
  },
  testTimeout: 30000,
};
