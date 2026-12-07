import { ApplicationConfig } from '@angular/core';
import { provideHttpClient, withInterceptors, withXhr } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { authInterceptor } from './core/auth/auth.interceptor';
import { apiBaseInterceptor } from './core/api/api-base.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [provideHttpClient(withXhr(), withInterceptors([apiBaseInterceptor, authInterceptor])), provideRouter(routes)]
};
