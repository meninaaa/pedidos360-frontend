import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RabbitAdminService } from '../../core/rabbit-admin.service';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-rabbit-admin',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-wrapper">
      <div class="page-header">
        <div>
          <h1>Administración de RabbitMQ</h1>
          <p class="subtitle">Colas, exchanges y bindings del clúster (rabbit1 + rabbit2). Acceso exclusivo para Admin.</p>
        </div>
        <div class="header-actions">
          <a *ngIf="!isProduction" href="http://localhost:15672" target="_blank" rel="noopener" class="btn-outline">
            Abrir Management UI
          </a>
          <button type="button" class="btn-outline" (click)="cargarTodo()">Actualizar</button>
        </div>
      </div>

      <div *ngIf="mensajeOk" class="banner banner-ok">
        <span>{{ mensajeOk }}</span>
        <button type="button" class="banner-close" (click)="mensajeOk = ''">&times;</button>
      </div>
      <div *ngIf="mensajeError" class="banner banner-err">
        <span>{{ mensajeError }}</span>
        <button type="button" class="banner-close" (click)="mensajeError = ''">&times;</button>
      </div>

      <!-- COLAS -->
      <div class="card">
        <h2>Colas</h2>
        <form class="inline-form" (ngSubmit)="crearCola()">
          <input name="qname" [(ngModel)]="colaForm.name" placeholder="nombre (ej: q.pedidos.nueva)" required />
          <input name="qdlx" [(ngModel)]="colaForm.deadLetterExchange" placeholder="dead-letter exchange (opcional)" />
          <input name="qdlk" [(ngModel)]="colaForm.deadLetterRoutingKey" placeholder="dead-letter routing key (opcional)" />
          <button type="submit" class="btn-primary-cta" [disabled]="guardando || !colaForm.name.trim()">Crear cola</button>
        </form>
        <div class="table-scroll">
          <table>
            <thead>
              <tr><th>Nombre</th><th>Listos</th><th>Sin ACK</th><th>Consumidores</th><th>Nodo</th><th></th></tr>
            </thead>
            <tbody>
              <tr *ngFor="let q of colas">
                <td>
                  <code>{{ q.name }}</code>
                  <span *ngIf="q.reserved" class="tag">base</span>
                </td>
                <td>{{ q.messagesReady ?? 0 }}</td>
                <td>{{ q.messagesUnacked ?? 0 }}</td>
                <td>{{ q.consumers ?? 0 }}</td>
                <td>{{ q.node }}</td>
                <td class="actions">
                  <button type="button" class="btn-danger" [disabled]="q.reserved || guardando" (click)="eliminarCola(q.name)">Eliminar</button>
                </td>
              </tr>
              <tr *ngIf="!colas.length"><td colspan="6" class="empty">{{ cargando ? 'Cargando…' : 'Sin colas para mostrar.' }}</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- EXCHANGES -->
      <div class="card">
        <h2>Exchanges</h2>
        <form class="inline-form" (ngSubmit)="crearExchange()">
          <input name="exname" [(ngModel)]="exchangeForm.name" placeholder="nombre (ej: ex.eventos)" required />
          <select name="extype" [(ngModel)]="exchangeForm.type">
            <option value="direct">direct</option>
            <option value="topic">topic</option>
            <option value="fanout">fanout</option>
          </select>
          <button type="submit" class="btn-primary-cta" [disabled]="guardando || !exchangeForm.name.trim()">Crear exchange</button>
        </form>
        <div class="table-scroll">
          <table>
            <thead><tr><th>Nombre</th><th>Tipo</th><th>Durable</th><th></th></tr></thead>
            <tbody>
              <tr *ngFor="let e of exchanges">
                <td>
                  <code>{{ e.name }}</code>
                  <span *ngIf="e.reserved" class="tag">base</span>
                </td>
                <td>{{ e.type }}</td>
                <td>{{ e.durable ? 'sí' : 'no' }}</td>
                <td class="actions">
                  <button type="button" class="btn-danger" [disabled]="e.reserved || guardando" (click)="eliminarExchange(e.name)">Eliminar</button>
                </td>
              </tr>
              <tr *ngIf="!exchanges.length"><td colspan="4" class="empty">{{ cargando ? 'Cargando…' : 'Sin exchanges para mostrar.' }}</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- BINDINGS -->
      <div class="card">
        <h2>Bindings</h2>
        <form class="inline-form" (ngSubmit)="crearBinding()">
          <select name="bex" [(ngModel)]="bindingForm.exchange" required>
            <option value="" disabled>exchange…</option>
            <option *ngFor="let e of exchanges" [value]="e.name">{{ e.name }}</option>
          </select>
          <select name="bq" [(ngModel)]="bindingForm.queue" required>
            <option value="" disabled>cola…</option>
            <option *ngFor="let q of colas" [value]="q.name">{{ q.name }}</option>
          </select>
          <input name="brk" [(ngModel)]="bindingForm.routingKey" placeholder="routing key (ej: pedidos.nuevo)" />
          <button type="submit" class="btn-primary-cta" [disabled]="guardando || !bindingForm.exchange || !bindingForm.queue">Crear binding</button>
        </form>
        <div class="table-scroll">
          <table>
            <thead><tr><th>Exchange</th><th>Cola</th><th>Routing key</th><th></th></tr></thead>
            <tbody>
              <tr *ngFor="let b of bindings">
                <td><code>{{ b.exchange }}</code></td>
                <td><code>{{ b.destination }}</code></td>
                <td><code>{{ b.routingKey }}</code></td>
                <td class="actions">
                  <button type="button" class="btn-danger" [disabled]="guardando"
                          (click)="eliminarBinding(b.exchange, b.destination, b.routingKey)">Eliminar</button>
                </td>
              </tr>
              <tr *ngIf="!bindings.length"><td colspan="4" class="empty">{{ cargando ? 'Cargando…' : 'Sin bindings para mostrar.' }}</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page-wrapper { padding: 24px 32px; color: #0f172a; }
    .page-header { display: flex; justify-content: space-between; align-items: center; gap: 16px; margin-bottom: 24px; }
    h1 { font-size: 26px; font-weight: 700; margin: 0 0 4px 0; }
    h2 { font-size: 18px; margin: 0 0 14px 0; }
    .subtitle { font-size: 14px; color: #64748b; margin: 0; }
    .header-actions { display: flex; align-items: center; gap: 10px; }
    .card { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin-bottom: 20px; }
    .inline-form { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 16px; }
    .inline-form input, .inline-form select {
      border: 1px solid #cbd5e1; border-radius: 8px; padding: 9px 12px; font-size: 14px; min-width: 190px;
    }
    .btn-primary-cta {
      background: #1d4ed8; color: #fff; border: none; border-radius: 8px; padding: 10px 18px;
      font-weight: 600; font-size: 14px; cursor: pointer;
    }
    .btn-primary-cta:hover:not(:disabled) { background: #1e40af; }
    .btn-primary-cta:disabled { opacity: .55; cursor: not-allowed; }
    .btn-outline {
      background: #fff; color: #0f172a; border: 1px solid #cbd5e1; border-radius: 8px; padding: 9px 16px;
      font-weight: 600; font-size: 14px; cursor: pointer; text-decoration: none;
    }
    .btn-danger {
      background: #fff; color: #b91c1c; border: 1px solid #fecaca; border-radius: 8px; padding: 6px 12px;
      font-size: 13px; font-weight: 600; cursor: pointer;
    }
    .btn-danger:hover:not(:disabled) { background: #fef2f2; }
    .btn-danger:disabled { opacity: .45; cursor: not-allowed; }
    .table-scroll { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; font-size: 14px; }
    th { text-align: left; color: #64748b; font-weight: 600; padding: 10px 12px; border-bottom: 1px solid #e2e8f0; }
    td { padding: 10px 12px; border-bottom: 1px solid #f1f5f9; }
    td.actions { text-align: right; }
    td.empty { text-align: center; color: #94a3b8; padding: 24px; }
    code { background: #f1f5f9; padding: 2px 6px; border-radius: 6px; font-size: 13px; }
    .tag { margin-left: 8px; font-size: 11px; background: #e0e7ff; color: #3730a3; border-radius: 999px; padding: 2px 8px; }
    .banner { display: flex; justify-content: space-between; align-items: center; border-radius: 8px; padding: 12px 16px; margin-bottom: 16px; font-size: 14px; }
    .banner-ok { background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; }
    .banner-err { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }
    .banner-close { background: none; border: none; font-size: 20px; cursor: pointer; color: inherit; }
  `]
})
export class RabbitAdminComponent implements OnInit {
  private rabbit = inject(RabbitAdminService);

  isProduction = environment.production || !environment.apiUrl.includes('localhost');

  colas: any[] = [];
  exchanges: any[] = [];
  bindings: any[] = [];

  cargando = false;
  guardando = false;
  mensajeOk = '';
  mensajeError = '';

  colaForm = { name: '', deadLetterExchange: '', deadLetterRoutingKey: '' };
  exchangeForm: { name: string; type: 'direct' | 'topic' | 'fanout' } = { name: '', type: 'direct' };
  bindingForm = { exchange: '', queue: '', routingKey: '' };

  ngOnInit(): void {
    this.cargarTodo();
  }

  cargarTodo(): void {
    this.cargando = true;
    this.rabbit.getQueues().subscribe({
      next: (res) => (this.colas = res || []),
      error: (err) => this.mostrarError(err, 'No se pudieron cargar las colas.')
    });
    this.rabbit.getExchanges().subscribe({
      next: (res) => (this.exchanges = res || []),
      error: (err) => this.mostrarError(err, 'No se pudieron cargar los exchanges.')
    });
    this.rabbit.getBindings().subscribe({
      next: (res) => {
        this.bindings = res || [];
        this.cargando = false;
      },
      error: (err) => {
        this.cargando = false;
        this.mostrarError(err, 'No se pudieron cargar los bindings.');
      }
    });
  }

  crearCola(): void {
    const payload: any = { name: this.colaForm.name.trim() };
    if (this.colaForm.deadLetterExchange.trim()) payload.deadLetterExchange = this.colaForm.deadLetterExchange.trim();
    if (this.colaForm.deadLetterRoutingKey.trim()) payload.deadLetterRoutingKey = this.colaForm.deadLetterRoutingKey.trim();
    this.ejecutar(this.rabbit.createQueue(payload), `Cola "${payload.name}" creada.`, () => {
      this.colaForm = { name: '', deadLetterExchange: '', deadLetterRoutingKey: '' };
    });
  }

  eliminarCola(name: string): void {
    if (!confirm(`¿Eliminar la cola "${name}"? Se perderán sus mensajes.`)) return;
    this.ejecutar(this.rabbit.deleteQueue(name), `Cola "${name}" eliminada.`);
  }

  crearExchange(): void {
    const payload = { name: this.exchangeForm.name.trim(), type: this.exchangeForm.type };
    this.ejecutar(this.rabbit.createExchange(payload), `Exchange "${payload.name}" creado.`, () => {
      this.exchangeForm = { name: '', type: 'direct' };
    });
  }

  eliminarExchange(name: string): void {
    if (!confirm(`¿Eliminar el exchange "${name}"?`)) return;
    this.ejecutar(this.rabbit.deleteExchange(name), `Exchange "${name}" eliminado.`);
  }

  crearBinding(): void {
    const payload = { ...this.bindingForm, routingKey: this.bindingForm.routingKey.trim() };
    this.ejecutar(this.rabbit.createBinding(payload), 'Binding creado.', () => {
      this.bindingForm = { exchange: '', queue: '', routingKey: '' };
    });
  }

  eliminarBinding(exchange: string, queue: string, routingKey: string): void {
    if (!confirm(`¿Eliminar el binding ${exchange} → ${queue} (${routingKey || 'sin routing key'})?`)) return;
    this.ejecutar(this.rabbit.deleteBinding({ exchange, queue, routingKey }), 'Binding eliminado.');
  }

  private ejecutar(op: any, okMsg: string, despues?: () => void): void {
    this.guardando = true;
    this.mensajeOk = '';
    this.mensajeError = '';
    op.subscribe({
      next: () => {
        this.guardando = false;
        this.mensajeOk = okMsg;
        if (despues) despues();
        this.cargarTodo();
      },
      error: (err: any) => {
        this.guardando = false;
        this.mostrarError(err, 'La operación no pudo completarse.');
      }
    });
  }

  private mostrarError(err: any, porDefecto: string): void {
    const cuerpo = err?.error;
    let msg: string | undefined;
    if (typeof cuerpo === 'string') {
      try { msg = JSON.parse(cuerpo)?.error; } catch { msg = cuerpo; }
    } else {
      msg = cuerpo?.error || cuerpo?.message;
    }
    this.mensajeError = msg || porDefecto;
  }
}
