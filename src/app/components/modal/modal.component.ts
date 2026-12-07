import { AfterViewInit, Component, ElementRef, EventEmitter, Input, Output, ViewChild } from '@angular/core';

@Component({
  selector: 'app-modal',
  template: `
    <dialog #dialogo (close)="fechado.emit()" [attr.aria-labelledby]="tituloId" [attr.data-tipo]="tipo">
      <div class="topo">
        @if (tipo === 'sucesso') {
          <span class="icone sucesso" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m4 12 5 5L20 6" /></svg>
          </span>
        } @else if (tipo === 'erro') {
          <span class="icone erro" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 3 2 21h20L12 3Z" /><path d="M12 9v5m0 3h.01" /></svg>
          </span>
        } @else if (tipo === 'perigo') {
          <span class="icone perigo" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5" /></svg>
          </span>
        }
        <button type="button" class="fechar" aria-label="Fechar" (click)="dialogo.close()">×</button>
      </div>
      <h2 [id]="tituloId">{{ titulo }}</h2>
      <ng-content />
    </dialog>
  `,
  styleUrl: './modal.component.css'
})
export class ModalComponent implements AfterViewInit {
  @Input({ required: true }) titulo = '';
  @Input({ required: true }) tituloId = '';
  @Input() tipo: 'sucesso' | 'erro' | 'perigo' | null = null;
  @Output() fechado = new EventEmitter<void>();
  @ViewChild('dialogo') dialogo!: ElementRef<HTMLDialogElement>;

  ngAfterViewInit(): void {
    this.dialogo.nativeElement.showModal();
  }
}
