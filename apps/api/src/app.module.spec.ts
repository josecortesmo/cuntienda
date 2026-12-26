import { describe, expect, it } from '@jest/globals';
import { AppModule } from './app.module';

describe('AppModule', () => {
  it('esta definido', () => {
    expect(AppModule).toBeDefined();
  });
});
