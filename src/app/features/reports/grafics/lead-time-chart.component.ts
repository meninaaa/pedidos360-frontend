import { AfterViewInit, Component, ElementRef, Input, OnChanges, SimpleChanges, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Chart, registerables } from 'chart.js';
import { PuntoLeadTime } from '../../../core/report.service';

Chart.register(...registerables);

type UnidadTiempo = 'segundos' | 'minutos' | 'horas';

@Component({
  selector: 'app-lead-time-chart',
  standalone: true,
  imports: [CommonModule],
  template: `
    <p *ngIf="!datos || datos.length === 0"
       style="margin: 0; padding: 48px 0; text-align: center; color: #a3a3a3; font-size: 14px;">
      Aún no hay pedidos entregados para calcular el lead time.
    </p>
    <canvas #canvasRef [style.display]="datos && datos.length ? 'block' : 'none'"></canvas>
  `
})
export class LeadTimeChartComponent implements AfterViewInit, OnChanges {
  @Input() datos: PuntoLeadTime[] = [];
  @ViewChild('canvasRef') canvasRef!: ElementRef<HTMLCanvasElement>;
  private chart?: Chart;

  ngAfterViewInit(): void {
    this.renderizar();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['datos'] && this.canvasRef) {
      this.renderizar();
    }
  }

  /** Lead time real de cada pedido, en minutos (el backend entrega horas con precisión de milisegundos). */
  private minutosDe(d: PuntoLeadTime): number {
    return d.leadTimeMinutos ?? d.leadTimeHoras * 60;
  }

  private renderizar(): void {
    if (this.chart) {
      this.chart.destroy();
      this.chart = undefined;
    }
    if (!this.datos || this.datos.length === 0) {
      return;
    }

    const minutos = this.datos.map(d => this.minutosDe(d));
    const maximo = Math.max(...minutos);

    // Unidad adaptativa: un pedido entregado en segundos no se debe ver como "0 horas".
    let unidad: UnidadTiempo = 'horas';
    let factor = 1 / 60;
    if (maximo < 1) {
      unidad = 'segundos';
      factor = 60;
    } else if (maximo < 120) {
      unidad = 'minutos';
      factor = 1;
    }
    const valores = minutos.map(m => Number((m * factor).toFixed(2)));

    this.chart = new Chart(this.canvasRef.nativeElement, {
      type: 'line',
      data: {
        labels: this.datos.map(d => `#${d.orderId}`),
        datasets: [{
          label: `Lead Time (${unidad})`,
          data: valores,
          borderColor: '#059669',
          backgroundColor: 'rgba(5, 150, 105, 0.1)',
          borderWidth: 2,
          fill: true,
          tension: 0.3,
          pointBackgroundColor: '#ffffff',
          pointBorderColor: '#059669',
          pointBorderWidth: 2,
          pointRadius: 4,
          pointHoverRadius: 6
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => `${ctx.parsed.y} ${unidad}`
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            title: { display: true, text: unidad.charAt(0).toUpperCase() + unidad.slice(1) },
            grid: { color: '#f1f5f9' },
            border: { display: false }
          },
          x: {
            grid: { display: false },
            border: { display: false }
          }
        }
      }
    });
  }
}
