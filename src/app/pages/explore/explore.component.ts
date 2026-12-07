import { Component, OnInit, OnDestroy, inject, ChangeDetectionStrategy } from '@angular/core';
import { Subscription } from 'rxjs';
import { HeaderComponent } from '../../components/header/header.component'; 
import { BackButtonComponent } from '../../components/back-button/back-button.component';
import { ModalComponent } from '../../components/modal/modal.component';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BarbershopApiService } from '../../core/api/barbershop-api.service';
import { BarbeariaResumo } from '../../core/models/models';

@Component({
    selector: 'app-explore',
    imports: [FormsModule, RouterLink, HeaderComponent, BackButtonComponent, ModalComponent],
    templateUrl: './explore.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './explore.component.css'
})
export class ExploreComponent implements OnInit, OnDestroy {
  private readonly api = inject(BarbershopApiService);

  latitude: number | null = null;
  longitude: number | null = null;
  raioKm: number | null = 10;
  termo = '';
  filtroAberto = false;
  barbearias: BarbeariaResumo[] = [];
  carregando = false;
  localizando = false;
  avisoSemBarbearias = false;
  mensagemLocalizacao = '';
  erroBusca = '';
  private consultaBusca?: Subscription;
  private avisouSemBarbearias = false;
  private destruido = false;

  ngOnInit(): void {
    this.localizar();
  }

  ngOnDestroy(): void {
    this.destruido = true;
    this.consultaBusca?.unsubscribe();
  }

  get barbeariasFiltradas(): BarbeariaResumo[] {
    const termo = this.termo.trim().toLowerCase();
    if (!termo) {
      return this.barbearias;
    }
    return this.barbearias.filter(b =>
      b.nome.toLowerCase().includes(termo) || b.endereco.toLowerCase().includes(termo)
    );
  }

  localizar(): void {
    if (this.localizando) {
      return;
    }
    this.consultaBusca?.unsubscribe();
    this.carregando = false;
    this.localizando = true;
    this.barbearias = [];
    this.erroBusca = '';
    if (!navigator.geolocation) {
      this.mensagemLocalizacao = 'Seu navegador não informa a localização. Mostrando todas as barbearias.';
      this.latitude = null;
      this.longitude = null;
      this.localizando = false;
      this.buscar();
      return;
    }
    navigator.geolocation.getCurrentPosition(
      posicao => {
        if (this.destruido) return;
        this.latitude = posicao.coords.latitude;
        this.longitude = posicao.coords.longitude;
        this.localizando = false;
        this.mensagemLocalizacao = '';
        this.buscar();
      },
      () => {
        if (this.destruido) return;
        this.latitude = null;
        this.longitude = null;
        this.localizando = false;
        this.mensagemLocalizacao = 'Não foi possível obter sua localização. Mostrando todas as barbearias, sem distância.';
        this.buscar();
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 }
    );
  }

  buscar(): void {
    if (this.localizando) {
      return;
    }
    this.consultaBusca?.unsubscribe();
    if (this.raioKm === null || !Number.isFinite(this.raioKm) || this.raioKm <= 0) {
      this.carregando = false;
      this.barbearias = [];
      this.erroBusca = 'Informe um raio maior que zero.';
      return;
    }
    this.carregando = true;
    this.barbearias = [];
    this.erroBusca = '';
    this.consultaBusca = this.api.buscarBarbearias(this.latitude, this.longitude, this.raioKm).subscribe({
      next: barbearias => {
        this.barbearias = barbearias;
        this.carregando = false;
        if (this.latitude !== null && this.longitude !== null && barbearias.length === 0 && !this.avisouSemBarbearias) {
          this.avisouSemBarbearias = true;
          this.avisoSemBarbearias = true;
        }
      },
      error: () => {
        this.barbearias = [];
        this.carregando = false;
        this.erroBusca = 'Não foi possível buscar barbearias. Tente novamente.';
      }
    });
  }

}
