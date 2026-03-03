import { HttpParams } from '@angular/common/http';

export function buildHttpParams(params: Record<string, any>): HttpParams {
  let httpParams = new HttpParams();
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value === null || value === undefined) return;

    if (Array.isArray(value)) {
      value.forEach(item => {
        if (item !== null && item !== undefined && item !== '' && !Number.isNaN(item)) {
          httpParams = httpParams.append(key, String(item));
        }
      });
      return;
    }

    const v = typeof value === 'string' ? value.trim() : value;
    if (v === '' || Number.isNaN(v)) return;

    httpParams = httpParams.set(key, String(v));
  });
  return httpParams;
}


