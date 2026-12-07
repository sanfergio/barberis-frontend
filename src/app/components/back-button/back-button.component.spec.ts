import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { BackButtonComponent } from './back-button.component';

describe('BackButtonComponent', () => {
  let location: jasmine.SpyObj<Location>;
  let router: jasmine.SpyObj<Router>;

  beforeEach(() => {
    location = jasmine.createSpyObj<Location>('Location', ['back']);
    router = jasmine.createSpyObj<Router>('Router', ['navigateByUrl']);
    router.navigateByUrl.and.resolveTo(true);
    TestBed.configureTestingModule({
      imports: [BackButtonComponent],
      providers: [{ provide: Location, useValue: location }, { provide: Router, useValue: router }]
    });
  });

  it('volta pelo histórico ao clicar', () => {
    if (window.navigation) {
      spyOnProperty(window.navigation, 'canGoBack', 'get').and.returnValue(true);
    } else {
      spyOnProperty(window.history, 'length', 'get').and.returnValue(2);
    }
    const fixture = TestBed.createComponent(BackButtonComponent);
    fixture.detectChanges();
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    expect(button.type).toBe('button');
    expect(button.getAttribute('aria-label')).toBe('Voltar');
    button.click();
    expect(location.back).toHaveBeenCalled();
    expect(router.navigateByUrl).not.toHaveBeenCalled();
  });

  it('usa o destino e o texto personalizados quando não há histórico', () => {
    if (window.navigation) {
      spyOnProperty(window.navigation, 'canGoBack', 'get').and.returnValue(false);
    } else {
      spyOnProperty(window.history, 'length', 'get').and.returnValue(1);
    }
    const fixture = TestBed.createComponent(BackButtonComponent);
    fixture.componentRef.setInput('texto', 'Voltar para busca');
    fixture.componentRef.setInput('fallback', '/explorar');
    fixture.detectChanges();
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    expect(button.getAttribute('aria-label')).toBe('Voltar para busca');
    button.click();
    expect(router.navigateByUrl).toHaveBeenCalledOnceWith('/explorar');
    expect(location.back).not.toHaveBeenCalled();
  });
});
