import { Component, Input, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { KafkaAdminService } from '../../core/kafka-admin.service';

@Component({
  selector: 'app-kafka-groups',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="page-wrapper" [class.embebido]="embebido">
      <div class="page-header">
        <div>
          <h1 *ngIf="!embebido">Consumer Groups de Kafka</h1>
          <p class="subtitle">Estado de los grupos, offsets confirmados y lag por partición.</p>
        </div>
        <button type="button" class="btn-outline" (click)="cargarGrupos()">Actualizar</button>
      </div>

      <div *ngIf="mensajeError" class="banner banner-err">{{ mensajeError }}</div>

      <div class="layout">
        <div class="card groups">
          <h2>Grupos</h2>
          <p *ngIf="cargando" class="empty">Cargando…</p>
          <p *ngIf="!cargando && !grupos.length" class="empty">No hay grupos de consumidores.</p>
          <button type="button" *ngFor="let g of grupos" class="group-item"
                  [class.active]="g === seleccionado" (click)="verDetalle(g)">
            {{ g }}
          </button>
        </div>

        <div class="card detail">
          <h2>Detalle</h2>
          <p *ngIf="!seleccionado" class="empty">Selecciona un grupo para ver sus offsets y lag.</p>
          <p *ngIf="cargandoDetalle" class="empty">Cargando detalle…</p>

          <ng-container *ngIf="detalle && !cargandoDetalle">
            <div class="kpis">
              <div class="kpi"><span>Grupo</span><strong>{{ detalle.groupId }}</strong></div>
              <div class="kpi"><span>Estado</span><strong>{{ detalle.state }}</strong></div>
              <div class="kpi"><span>Miembros</span><strong>{{ detalle.membersCount ?? detalle.memberCount ?? 0 }}</strong></div>
              <div class="kpi" [class.warn]="detalle.totalLag > 0"><span>Lag total</span><strong>{{ detalle.totalLag }}</strong></div>
            </div>

            <div class="table-scroll">
              <table>
                <thead>
                  <tr><th>Tópico</th><th>Partición</th><th>Offset actual</th><th>Último offset</th><th>Lag</th></tr>
                </thead>
                <tbody>
                  <tr *ngFor="let p of particiones">
                    <td><code>{{ p.topic }}</code></td>
                    <td>{{ p.partition }}</td>
                    <td>{{ p.currentOffset }}</td>
                    <td>{{ p.endOffset }}</td>
                    <td [class.lag-alto]="p.lag > 0">{{ p.lag }}</td>
                  </tr>
                  <tr *ngIf="!particiones.length"><td colspan="5" class="empty">El grupo no tiene offsets confirmados.</td></tr>
                </tbody>
              </table>
            </div>
          </ng-container>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page-wrapper { padding: 24px 32px; color: #0f172a; }
    .page-wrapper.embebido { padding: 0; }
    .page-header { display: flex; justify-content: space-between; align-items: center; gap: 16px; margin-bottom: 24px; }
    h1 { font-size: 26px; font-weight: 700; margin: 0 0 4px 0; }
    h2 { font-size: 18px; margin: 0 0 14px 0; }
    .subtitle { font-size: 14px; color: #64748b; margin: 0; }
    .layout { display: grid; grid-template-columns: 280px 1fr; gap: 20px; align-items: start; }
    @media (max-width: 900px) { .layout { grid-template-columns: 1fr; } }
    .card { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; }
    .group-item {
      display: block; width: 100%; text-align: left; background: #f8fafc; border: 1px solid #e2e8f0;
      border-radius: 8px; padding: 10px 12px; margin-bottom: 8px; font-size: 14px; cursor: pointer;
    }
    .group-item:hover { background: #eff6ff; }
    .group-item.active { background: #dbeafe; border-color: #93c5fd; font-weight: 600; }
    .kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 12px; margin-bottom: 18px; }
    .kpi { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px; }
    .kpi span { display: block; font-size: 12px; color: #64748b; margin-bottom: 4px; }
    .kpi strong { font-size: 16px; }
    .kpi.warn { background: #fffbeb; border-color: #fde68a; }
    .btn-outline {
      background: #fff; color: #0f172a; border: 1px solid #cbd5e1; border-radius: 8px; padding: 9px 16px;
      font-weight: 600; font-size: 14px; cursor: pointer;
    }
    .table-scroll { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; font-size: 14px; }
    th { text-align: left; color: #64748b; font-weight: 600; padding: 10px 12px; border-bottom: 1px solid #e2e8f0; }
    td { padding: 10px 12px; border-bottom: 1px solid #f1f5f9; }
    td.lag-alto { color: #b45309; font-weight: 700; }
    td.empty, p.empty { text-align: center; color: #94a3b8; padding: 16px; margin: 0; }
    code { background: #f1f5f9; padding: 2px 6px; border-radius: 6px; font-size: 13px; }
    .banner { border-radius: 8px; padding: 12px 16px; margin-bottom: 16px; font-size: 14px; }
    .banner-err { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }
  `]
})
export class KafkaGroupsComponent implements OnInit {
  @Input() embebido = false;

  private kafka = inject(KafkaAdminService);

  grupos: string[] = [];
  seleccionado = '';
  detalle: any = null;
  particiones: any[] = [];

  cargando = false;
  cargandoDetalle = false;
  mensajeError = '';

  ngOnInit(): void {
    this.cargarGrupos();
  }

  cargarGrupos(): void {
    this.cargando = true;
    this.mensajeError = '';
    this.kafka.getConsumerGroups().subscribe({
      next: (res) => {
        this.grupos = res || [];
        this.cargando = false;
        if (this.seleccionado) {
          this.verDetalle(this.seleccionado);
        }
      },
      error: (err) => {
        this.cargando = false;
        this.mensajeError = err?.error?.error || 'No se pudieron cargar los consumer groups.';
      }
    });
  }

  verDetalle(grupo: string): void {
    this.seleccionado = grupo;
    this.cargandoDetalle = true;
    this.kafka.getConsumerGroupDetail(grupo).subscribe({
      next: (res) => {
        this.detalle = res;
        // Tolerante al nombre del campo que devuelve el backend para las particiones
        this.particiones = res?.partitionOffsets || res?.partitions || res?.offsets || [];
        this.cargandoDetalle = false;
      },
      error: (err) => {
        this.cargandoDetalle = false;
        this.detalle = null;
        this.particiones = [];
        this.mensajeError = err?.error?.error || 'No se pudo cargar el detalle del grupo.';
      }
    });
  }
}
