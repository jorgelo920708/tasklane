import { HttpErrorResponse } from '@angular/common/http';
import { translate } from '../languages/translate';

export function errorMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    const body: unknown = error.error;
    if (typeof body === 'object' && body !== null) {
      if ('detail' in body && typeof body.detail === 'string') return body.detail;
      if ('title' in body && typeof body.title === 'string') return body.title;
    }
    if (error.status === 0) return translate('common.errors.network');
  }
  return translate('common.errors.requestFailed');
}
