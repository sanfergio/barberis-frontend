import { Routes } from '@angular/router';
import { ExploreComponent } from './pages/explore/explore.component';
import { LandingComponent } from './pages/landing/landing.component';
import { BarbershopComponent } from './pages/barbershop/barbershop.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { ClientLoginComponent } from './pages/client/login/client-login.component';
import { ClientRegisterComponent } from './pages/client/register/client-register.component';
import { BarberLoginComponent } from './pages/barber/login/barber-login.component';
import { BarberRegisterComponent } from './pages/barber/register/barber-register.component';
import { papelGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  { path: '', component: LandingComponent },
  { path: 'explorar', component: ExploreComponent },
  { path: 'barbearias/:nickname', component: BarbershopComponent },
  { path: 'painel', component: DashboardComponent, canActivate: [papelGuard('Barbeiro')] },
  { path: 'barbeiro/entrar', component: BarberLoginComponent },
  { path: 'barbeiro/cadastro', component: BarberRegisterComponent },
  { path: 'cliente/entrar', component: ClientLoginComponent },
  { path: 'cliente/cadastro', component: ClientRegisterComponent }
];
