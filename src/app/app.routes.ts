import { Routes } from '@angular/router';
import { ExploreComponent } from './pages/explore/explore.component';
import { AppointmentsComponent } from './pages/appointments/appointments.component';
import { TermsComponent } from './pages/terms/terms.component';
import { LandingComponent } from './pages/landing/landing.component';
import { BarbershopComponent } from './pages/barbershop/barbershop.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { RemindersComponent } from './pages/reminders/reminders.component';
import { ClientLoginComponent } from './pages/client/login/client-login.component';
import { ClientRegisterComponent } from './pages/client/register/client-register.component';
import { BarberLoginComponent } from './pages/barber/login/barber-login.component';
// import { BarberRegisterComponent } from './pages/barber/register/barber-register.component';
import { papelGuard, publicoGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  { path: '', component: LandingComponent, canActivate: [publicoGuard] },
  { path: 'explorar', component: ExploreComponent },
  { path: 'cliente/agendamentos', component: AppointmentsComponent, canActivate: [papelGuard('Cliente')] },
  { path: 'cliente/notificacoes', component: RemindersComponent, canActivate: [papelGuard('Cliente')] },
  { path: 'termos', component: TermsComponent },
  { path: 'barbearias/:nickname', component: BarbershopComponent },
  { path: 'partner/anuncio/:id', component: BarbershopComponent, canActivate: [papelGuard('Barbeiro')], data: { previa: true } },
  { path: 'partner', pathMatch: 'full', redirectTo: '/partner/painel/agenda' },
  { path: 'partner/painel', pathMatch: 'full', redirectTo: '/partner/painel/agenda' },
  { path: 'partner/painel/agenda', component: DashboardComponent, canActivate: [papelGuard('Barbeiro')], data: { secao: 'agenda' } },
  { path: 'partner/painel/lembretes', component: RemindersComponent, canActivate: [papelGuard('Barbeiro')] },
  { path: 'partner/painel/barbeiros', component: DashboardComponent, canActivate: [papelGuard('Barbeiro')], data: { secao: 'barbeiros' } },
  { path: 'partner/painel/pagina', component: DashboardComponent, canActivate: [papelGuard('Barbeiro')], data: { secao: 'pagina' } },
  { path: 'partner/painel/feedbacks', component: DashboardComponent, canActivate: [papelGuard('Barbeiro')], data: { secao: 'feedbacks' } },
  { path: 'partner/painel/servicos', component: DashboardComponent, canActivate: [papelGuard('Barbeiro')], data: { secao: 'servicos' } },
  { path: 'partner/painel/pacotes', component: DashboardComponent, canActivate: [papelGuard('Barbeiro')], data: { secao: 'pacotes' } },
  { path: 'partner/entrar', component: BarberLoginComponent },
  // { path: 'partner/cadastro', component: BarberRegisterComponent },
  { path: 'partner/cadastro', redirectTo: 'partner/entrar', pathMatch: 'full' },
  { path: 'painel', redirectTo: 'partner/painel', pathMatch: 'full' },
  { path: 'barbeiro/entrar', redirectTo: 'partner/entrar', pathMatch: 'full' },
  { path: 'barbeiro/cadastro', redirectTo: 'partner/entrar', pathMatch: 'full' },
  { path: 'cliente/entrar', component: ClientLoginComponent },
  { path: 'cliente/cadastro', component: ClientRegisterComponent }
];
