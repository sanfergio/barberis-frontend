import { ChangeDetectionStrategy, Component } from '@angular/core';
import { HeaderComponent } from '../../components/header/header.component';
import { BackButtonComponent } from '../../components/back-button/back-button.component';

@Component({
  selector: 'app-terms',
  imports: [HeaderComponent, BackButtonComponent],
  templateUrl: './terms.component.html',
  changeDetection: ChangeDetectionStrategy.Eager
})
export class TermsComponent {}
