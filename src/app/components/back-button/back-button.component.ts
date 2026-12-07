import { Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input, inject } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-back-button',
  templateUrl: './back-button.component.html',
  styleUrl: './back-button.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class BackButtonComponent {
  @Input() texto = 'Voltar';
  @Input() fallback = '/';

  private readonly location = inject(Location);
  private readonly router = inject(Router);

  voltar(): void {
    if (window.navigation?.canGoBack ?? window.history.length > 1) {
      this.location.back();
    } else {
      void this.router.navigateByUrl(this.fallback);
    }
  }
}
