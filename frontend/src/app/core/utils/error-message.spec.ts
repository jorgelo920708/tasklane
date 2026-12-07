import { HttpErrorResponse } from '@angular/common/http';
import { errorMessage } from './error-message';
describe('errorMessage', () => {
  it('uses safe ProblemDetails fields', () => {
    expect(
      errorMessage(new HttpErrorResponse({ error: { detail: 'Choose a date', title: 'Invalid' } })),
    ).toBe('Choose a date');
    expect(errorMessage(new HttpErrorResponse({ status: 400, error: { title: 'Invalid' } }))).toBe(
      'Invalid',
    );
  });
  it('handles network failures and unknown error payloads', () => {
    expect(errorMessage(new HttpErrorResponse({ status: 0 }))).toContain('Unable to reach');
    expect(errorMessage(new Error())).toContain('Please try again');
    expect(errorMessage(new HttpErrorResponse({ status: 500, error: 'oops' }))).toContain(
      'Please try again',
    );
  });
});
