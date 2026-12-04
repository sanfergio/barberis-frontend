import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from './auth.service';
import { Papel } from '../models/models';

export const papelGuard = (papel: Papel): CanActivateFn => () => {
  const auth = inject(AuthService);
  return auth.sessao()?.papel === papel ? true : inject(Router).createUrlTree([`/${papel.toLowerCase()}/entrar`]);
};
