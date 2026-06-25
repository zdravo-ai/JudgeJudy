# Testing Guide

## Test Structure

```
__tests__/
  unit/         # Unit tests for individual modules
  integration/  # Integration tests with dependencies
  e2e/          # End-to-end tests
```

## Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run with coverage
npx vitest --coverage
```

## Writing Tests

### Unit Tests

Test individual functions in isolation with mocked dependencies:

```typescript
import { describe, it, expect } from 'vitest'
import { myFunction } from '../src/my-module'

describe('myFunction', () => {
  it('should return expected result', () => {
    expect(myFunction('input')).toBe('expected')
  })
})
```

## Coverage Requirements

- Lines: 80%+
- Branches: 75%+
- Functions: 80%+
- Statements: 80%+

## CI Integration

Tests run automatically on every push and pull request via GitHub Actions.
