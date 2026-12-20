import { HttpInterceptorFn } from '@angular/common/http';

/**
 * Interceptor që i shton header-in Authorization (Bearer JWT)
 * të gjitha kërkesave HTTP drejt API-së.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = localStorage.getItem('token');
  if (token) {
    req = req.clone({
      setHeaders: { Authorization: `Bearer ${token}` },
    });
  }
  return next(req);
};