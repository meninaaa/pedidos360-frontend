import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { MsalService } from '@azure/msal-angular';
import { environment } from '../../../environments/environment';
import { ProductImageService } from '../../core/product-image.service';

type Vitrina = 'destacados' | 'ultimas' | 'todo';

interface ProductoVista {
  id: number;
  nombre: string;
  precio: number;
  stock: number;
  categoria: string;
  descripcion: string;
  imagenes: string[];
  sku: string;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit, OnDestroy {
  userName: string = '';
  userRoleStr: string = '';

  isAdmin: boolean = false;
  isOperator: boolean = false;
  isCustomer: boolean = false;

  resumenAdmin: any = { ventasTotales: 0, pedidosActivos: 0 };
  pedidosCliente: any[] = [];
  pedidosOperador: any[] = [];
  pedidosTodos: any[] = [];

  // Catálogo para la vitrina
  productos: ProductoVista[] = [];
  cargandoCatalogo = true;

  // Carrusel
  vitrina: Vitrina = 'destacados';
  indice = 0;
  pausado = false;
  autoplay = true;
  readonly intervaloMs = 6000;
  private temporizador: any = null;

  constructor(
    private http: HttpClient,
    private msalService: MsalService,
    public imgs: ProductImageService
  ) {}

  ngOnInit(): void {
    try {
      this.autoplay = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      this.autoplay = true;
    }
    this.verificarRolYUsuario();
    this.cargarDatosDashboard();
    this.cargarCatalogo();
    this.iniciarAutoplay();
  }

  ngOnDestroy(): void {
    this.detenerAutoplay();
  }

  // ───────────────────────── Usuario y rol ─────────────────────────

  get primerNombre(): string {
    const nombre = (this.userName || '').trim().split(/\s+/)[0] || '';
    return nombre ? nombre.charAt(0).toUpperCase() + nombre.slice(1).toLowerCase() : '';
  }

  verificarRolYUsuario() {
    const accounts = this.msalService.instance.getAllAccounts();
    if (accounts.length > 0) {
      const account = accounts[0];
      this.userName = account.name || account.username;
      const name = (account.name || '').toLowerCase();
      const email = (account.username || '').toLowerCase();
      const claims: any = account.idTokenClaims;
      const roles = claims?.roles || [];

      const hasAdminRole = roles.includes('Administrador') || roles.includes('Admin');
      const hasOperatorRole = roles.includes('Operador de Logística') || roles.includes('Operador');
      const isExplicitClient = name.includes('cliente') || email.includes('cliente') || roles.includes('Cliente') || roles.includes('Customer');

      this.isAdmin = false;
      this.isOperator = false;
      this.isCustomer = false;

      if (isExplicitClient) {
        this.isCustomer = true;
      } else if (hasAdminRole) {
        this.isAdmin = true;
      } else if (hasOperatorRole) {
        this.isOperator = true;
      } else {
        this.isCustomer = true;
      }

      this.userRoleStr = this.isAdmin ? 'Administrador' : this.isOperator ? 'Operador Logístico' : 'Cliente Corporativo';
    }
  }

  // ───────────────────────── Carga de datos ─────────────────────────

  cargarDatosDashboard() {
    if (this.isAdmin) {
      this.http.get<any>(`${environment.apiUrl}/reports/summary`).subscribe({
        next: (res) => {
          if (res) {
            this.resumenAdmin = {
              ...this.resumenAdmin,
              ...res,
              ventasTotales: res.ventasTotales || this.resumenAdmin.ventasTotales || 0,
              pedidosActivos: res.pedidosActivos || this.resumenAdmin.pedidosActivos || 0
            };
          }
        },
        error: (err) => console.error('Error cargando resumen admin:', err)
      });

      this.http.get<any[]>(`${environment.apiUrl}/orders/pending`).subscribe({
        next: (res) => this.pedidosOperador = res || [],
        error: (err) => console.error('Error cargando pendientes para admin:', err)
      });

      this.http.get<any[]>(`${environment.apiUrl}/orders`).subscribe({
        next: (allOrders) => {
          const lista = Array.isArray(allOrders) ? allOrders : [];
          this.pedidosTodos = lista;
          const activos = lista.filter((o) => this.esActivo(o)).length;
          const ingresos = lista
            .filter((o) => o.status === 'ENTREGADO')
            .reduce((acc, o) => acc + (Number(o.total) || 0), 0);

          if (!this.resumenAdmin?.pedidosActivos && activos > 0) {
            this.resumenAdmin = { ...this.resumenAdmin, pedidosActivos: activos };
          }
          if (!this.resumenAdmin?.ventasTotales && ingresos > 0) {
            this.resumenAdmin = { ...this.resumenAdmin, ventasTotales: ingresos };
          }
        },
        error: (err) => console.error('Error cargando pedidos totales para respaldo:', err)
      });
    } else if (this.isCustomer) {
      const accounts = this.msalService.instance.getAllAccounts();
      const email = accounts.length > 0 ? accounts[0].username : '';
      this.http.get<any[]>(`${environment.apiUrl}/orders/customer?email=${encodeURIComponent(email)}`).subscribe({
        next: (res) => this.pedidosCliente = res || [],
        error: (err) => console.error('Error cargando pedidos de cliente:', err)
      });
    } else if (this.isOperator) {
      this.http.get<any[]>(`${environment.apiUrl}/orders/pending`).subscribe({
        next: (res) => this.pedidosOperador = res || [],
        error: (err) => console.error('Error cargando pendientes de operador:', err)
      });
    }
  }

  cargarCatalogo() {
    this.http.get<any>(`${environment.apiUrl}/catalog`).subscribe({
      next: (res) => this.procesarCatalogo(res),
      error: () => {
        this.http.get<any>(`${environment.apiUrl}/catalog/products`).subscribe({
          next: (res) => this.procesarCatalogo(res),
          error: (err) => {
            console.error('Error cargando catálogo para la vitrina:', err);
            this.cargandoCatalogo = false;
          }
        });
      }
    });
  }

  private procesarCatalogo(res: any) {
    const lista: any[] = Array.isArray(res) ? res : Array.isArray(res?.content) ? res.content : Array.isArray(res?.items) ? res.items : [];
    this.productos = lista.map((p) => {
      const cat = this.imgs.categoria(p);
      return {
        id: p.id,
        nombre: p.nombre || p.name || 'Producto',
        precio: Number(p.precio ?? p.price ?? 0),
        stock: Number(p.stock ?? p.inventory ?? 0),
        categoria: cat.etiqueta,
        descripcion: cat.descripcion,
        imagenes: this.imgs.imagenes(p),
        sku: this.imgs.sku(p)
      };
    });
    this.cargandoCatalogo = false;
    this.indice = 0;
  }

  // ───────────────────────── Vitrina (carrusel) ─────────────────────────

  private get conFoto(): ProductoVista[] {
    return this.productos.filter((p) => p.stock > 0 && p.imagenes[0] !== this.imgs.placeholder);
  }

  /**
   * Destacados: los productos con foto y stock de mayor valor.
   * Últimas unidades: los de menor inventario (quedan menos de 10).
   * Todo: el catálogo completo con stock.
   */
  get slides(): ProductoVista[] {
    const base = this.conFoto;
    if (this.vitrina === 'ultimas') {
      return base.filter((p) => p.stock < 10).sort((a, b) => a.stock - b.stock);
    }
    if (this.vitrina === 'todo') {
      return base;
    }
    return [...base].sort((a, b) => b.precio - a.precio).slice(0, 6);
  }

  get cuentaUltimas(): number {
    return this.conFoto.filter((p) => p.stock < 10).length;
  }

  get actual(): ProductoVista | null {
    const lista = this.slides;
    return lista.length ? lista[Math.min(this.indice, lista.length - 1)] : null;
  }

  cambiarVitrina(v: Vitrina) {
    this.vitrina = v;
    this.indice = 0;
    this.reiniciarAutoplay();
  }

  ir(i: number) {
    const n = this.slides.length;
    if (!n) return;
    this.indice = ((i % n) + n) % n;
    this.reiniciarAutoplay();
  }

  siguiente() { this.ir(this.indice + 1); }
  anterior() { this.ir(this.indice - 1); }

  pausar(valor: boolean) { this.pausado = valor; }

  private iniciarAutoplay() {
    this.detenerAutoplay();
    if (!this.autoplay) return;
    this.temporizador = setInterval(() => {
      if (!this.pausado && this.slides.length > 1) {
        this.indice = (this.indice + 1) % this.slides.length;
      }
    }, this.intervaloMs);
  }

  private detenerAutoplay() {
    if (this.temporizador) {
      clearInterval(this.temporizador);
      this.temporizador = null;
    }
  }

  private reiniciarAutoplay() {
    this.iniciarAutoplay();
  }

  /** 0 a 100 según el inventario (60 unidades o más = barra llena). */
  nivel(stock: number): number {
    return Math.min(100, Math.round((stock / 60) * 100));
  }

  segmentos(stock: number): boolean[] {
    const llenos = Math.min(10, Math.ceil((stock / 60) * 10));
    return Array.from({ length: 10 }, (_, i) => i < llenos);
  }

  estadoStock(stock: number): { texto: string; clase: string } {
    if (stock === 0) return { texto: 'Agotado', clase: 'rojo' };
    if (stock < 10) return { texto: stock === 1 ? 'Queda 1 unidad' : `Quedan ${stock} unidades`, clase: 'ambar' };
    return { texto: `${stock} unidades disponibles`, clase: 'verde' };
  }

  // ───────────────────────── Indicadores ─────────────────────────

  esActivo(o: any): boolean {
    return o.status !== 'ENTREGADO' && o.status !== 'CANCELADO' && o.status !== 'RECHAZADO';
  }

  get pedidosActivosCliente(): number {
    return this.pedidosCliente.filter((o) => this.esActivo(o)).length;
  }

  get totalComprado(): number {
    return this.pedidosCliente
      .filter((o) => o.status !== 'CANCELADO' && o.status !== 'RECHAZADO')
      .reduce((acc, o) => acc + (Number(o.total) || 0), 0);
  }

  get enCamino(): number {
    const lista = this.isCustomer ? this.pedidosCliente : this.pedidosOperador;
    return lista.filter((o) => o.status === 'DESPACHADO').length;
  }

  get kpis(): { etiqueta: string; valor: number; moneda?: boolean; alerta?: boolean }[] {
    const critico = this.stockCritico.length;
    if (this.isAdmin) {
      return [
        { etiqueta: 'Ingresos totales', valor: Number(this.resumenAdmin.ventasTotales) || 0, moneda: true },
        { etiqueta: 'Pedidos activos', valor: Number(this.resumenAdmin.pedidosActivos) || 0 },
        { etiqueta: 'Productos en catálogo', valor: this.productos.length },
        { etiqueta: 'Con stock crítico', valor: critico, alerta: critico > 0 }
      ];
    }
    if (this.isOperator) {
      return [
        { etiqueta: 'Pedidos por gestionar', valor: this.pedidosOperador.length },
        { etiqueta: 'Despachados en camino', valor: this.enCamino },
        { etiqueta: 'Productos en catálogo', valor: this.productos.length },
        { etiqueta: 'Con stock crítico', valor: critico, alerta: critico > 0 }
      ];
    }
    return [
      { etiqueta: 'Mis pedidos activos', valor: this.pedidosActivosCliente },
      { etiqueta: 'En camino', valor: this.enCamino },
      { etiqueta: 'Total comprado', valor: this.totalComprado, moneda: true },
      { etiqueta: 'Productos disponibles', valor: this.productos.filter((p) => p.stock > 0).length }
    ];
  }

  get stockCritico(): ProductoVista[] {
    return this.productos.filter((p) => p.stock < 10).sort((a, b) => a.stock - b.stock);
  }

  get pedidosRecientes(): any[] {
    let lista: any[];
    if (this.isCustomer) lista = this.pedidosCliente;
    else if (this.isAdmin) lista = this.pedidosTodos.length ? this.pedidosTodos.filter((o) => this.esActivo(o)) : this.pedidosOperador;
    else lista = this.pedidosOperador;
    return [...lista].sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0)).slice(0, 5);
  }

  /** Categorías con su foto representativa y cantidad de productos. */
  get categorias(): { nombre: string; cantidad: number; imagen: string }[] {
    const mapa = new Map<string, { nombre: string; cantidad: number; imagen: string }>();
    for (const p of this.productos) {
      const actual = mapa.get(p.categoria);
      if (actual) {
        actual.cantidad++;
        if (actual.imagen === this.imgs.placeholder) actual.imagen = p.imagenes[0];
      } else {
        mapa.set(p.categoria, { nombre: p.categoria, cantidad: 1, imagen: p.imagenes[0] });
      }
    }
    return [...mapa.values()].sort((a, b) => b.cantidad - a.cantidad);
  }

  // ───────────────────────── Pedidos ─────────────────────────

  imagenesPedido(pedido: any): { src: string; nombre: string }[] {
    const items: any[] = pedido?.items?.length ? pedido.items : pedido?.productId ? [{ productId: pedido.productId }] : [];
    return items.slice(0, 3).map((it) => {
      const prod = this.productos.find((p) => p.id === it.productId);
      return { src: prod ? prod.imagenes[0] : this.imgs.placeholder, nombre: prod?.nombre || 'Producto' };
    });
  }

  unidadesPedido(pedido: any): number {
    const items: any[] = pedido?.items || [];
    return items.reduce((acc, it) => acc + (Number(it.quantity) || 0), 0);
  }

  etiquetaEstado(estado: string): string {
    const map: Record<string, string> = {
      CREADO: 'Creado',
      ACEPTADO: 'Aceptado',
      EN_PREPARACION: 'En preparación',
      DESPACHADO: 'Despachado',
      ENTREGADO: 'Entregado',
      CANCELADO: 'Cancelado',
      RECHAZADO: 'Rechazado'
    };
    return map[estado] || estado;
  }

  claseEstado(estado: string): string {
    switch (estado) {
      case 'ENTREGADO': return 'verde';
      case 'DESPACHADO': return 'azul';
      case 'EN_PREPARACION': return 'violeta';
      case 'CANCELADO':
      case 'RECHAZADO': return 'rojo';
      default: return 'gris';
    }
  }

  trackById(_: number, item: { id: number }) { return item.id; }
}
