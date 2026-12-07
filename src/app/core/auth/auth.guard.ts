import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from './auth.service';
import { Papel } from '../models/models';

export const papelGuard = (papel: Papel): CanActivateFn => () => {
  const auth = inject(AuthService);
  return auth.sessao()?.papel === papel ? true : inject(Router).createUrlTree([papel === 'Barbeiro' ? '/partner/entrar' : '/cliente/entrar']);
};

export const publicoGuard: CanActivateFn = () =>
  inject(AuthService).sessao()?.papel === 'Barbeiro'
    ? inject(Router).createUrlTree(['/partner/painel'])
    : true;
