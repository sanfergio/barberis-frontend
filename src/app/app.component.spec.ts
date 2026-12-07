import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AppComponent } from './app.component';

@Component({ template: '' })
class PaginaTeste {}

describe('Rodapé das páginas de cliente', () => {
  it('aparece para clientes, mas não na home nem no painel do parceiro', async () => {
    TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [provideRouter([
        { path: '', component: PaginaTeste },
        { path: 'explorar', component: PaginaTeste },
        { path: 'cliente/entrar', component: PaginaTeste },
        { path: 'partner/painel/agenda', component: PaginaTeste }
      ])]
    });
    const fixture = TestBed.createComponent(AppComponent);
    const router = TestBed.inject(Router);
    for (const [rota, esperado] of [['/', false], ['/explorar', true], ['/cliente/entrar', true], ['/partner/painel/agenda', false]] as const) {
      await router.navigateByUrl(rota);
      fixture.detectChanges();
      expect(!!fixture.nativeElement.querySelector('app-footer')).toBe(esperado);
    }
    fixture.destroy();
  });
});
