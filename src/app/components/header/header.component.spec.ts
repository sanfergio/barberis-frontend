import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HeaderComponent } from './header.component';
import { NotificationsService } from '../../core/notifications/notifications.service';
import { signal } from '@angular/core';

describe('Notificações no cabeçalho', () => {
  afterEach(() => localStorage.clear());

  it('mostra o link para lembretes somente ao parceiro autenticado', () => {
    localStorage.setItem('barberis.sessao', JSON.stringify({ token: 'teste', papel: 'Barbeiro', nome: 'Parceiro' }));
    TestBed.configureTestingModule({ imports: [HeaderComponent], providers: [provideRouter([]), provideHttpClient(),
      { provide: NotificationsService, useValue: { naoLidas: signal(2) } }] });
    const fixture = TestBed.createComponent(HeaderComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('a[aria-label="Ver notificações"]').getAttribute('href')).toBe('/partner/painel/lembretes');
    expect(fixture.nativeElement.querySelector('.contador').textContent.trim()).toBe('2');
  });

  it('mostra o link para notificações ao cliente autenticado', () => {
    localStorage.setItem('barberis.sessao', JSON.stringify({ token: 'teste', papel: 'Cliente', nome: 'Cliente' }));
    TestBed.configureTestingModule({ imports: [HeaderComponent], providers: [provideRouter([]), provideHttpClient(),
      { provide: NotificationsService, useValue: { naoLidas: signal(0) } }] });
    const fixture = TestBed.createComponent(HeaderComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('a[aria-label="Ver notificações"]').getAttribute('href')).toBe('/cliente/notificacoes');
  });

  it('não mostra notificações sem autenticação', () => {
    localStorage.clear();
    TestBed.configureTestingModule({ imports: [HeaderComponent], providers: [provideRouter([]), provideHttpClient(),
      { provide: NotificationsService, useValue: { naoLidas: signal(0) } }] });
    const fixture = TestBed.createComponent(HeaderComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('a[aria-label="Ver notificações"]')).toBeNull();
  });
});
