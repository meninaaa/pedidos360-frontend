import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MsalService } from '@azure/msal-angular';
import { environment } from '../../../environments/environment';
import { ProductImageService } from '../../core/product-image.service';
import { CartService } from '../../core/cart.service';

@Component({
  selector: 'app-catalog',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './catalog.component.html',
  styleUrls: ['./catalog.component.css']
})
export class CatalogComponent implements OnInit {
  productos: any[] = [];

  isAdmin: boolean = false;
  isOperator: boolean = false;
  isCustomer: boolean = false;

  filtroTexto: string = '';
  filtroDisponibilidad: string = 'todos';
  categoriaFiltro: string = '';
  private productoPendiente: number | null = null;

  // Compra del cliente
  userEmail: string = '';
  carritoAbierto = false;
  cantidadDetalle = 1;
  enviandoPedido = false;
  errorPedido = '';
  pedidoCreado: any = null;

  // Variables de paginación (12 por página en tarjetas, 10 en tabla)
  paginaActual: number = 1;
  vista: 'tarjetas' | 'tabla' = 'tarjetas';

  get itemsPorPagina(): number {
    return this.vista === 'tarjetas' ? 12 : 10;
  }

  // Detalle de producto con galería de 4 imágenes
  productoDetalle: any = null;
  imagenActiva: number = 0;

  mostrarModal = false;
  modoEdicion = false;
  productoActual: any = { id: null, nombre: '', precio: 0, stock: 0, estado: 'DISPONIBLE' };

  notificacion: string = '';
  productoAEliminar: any = null;

  constructor(
    private http: HttpClient,
    private msalService: MsalService,
    public imgs: ProductImageService,
    public cart: CartService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    const params = this.route.snapshot.queryParamMap;
    this.categoriaFiltro = params.get('categoria') || '';
    const prod = Number(params.get('producto'));
    this.productoPendiente = prod > 0 ? prod : null;
    this.verificarRolYUsuario();
    this.cargarCatalogo();
  }

  mostrarNotificacion(mensaje: string) {
    this.notificacion = mensaje;
    setTimeout(() => {
      this.notificacion = '';
    }, 3500);
  }

  verificarRolYUsuario() {
    const accounts = this.msalService.instance.getAllAccounts();
    if (accounts.length > 0) {
      const account = accounts[0];
      this.userEmail = account.username;
      const name = (account.name || '').toLowerCase();
      const email = (account.username || '').toLowerCase();
      const claims: any = account.idTokenClaims;
      const roles = claims?.roles || [];

      const hasAdminRole = roles.includes('Administrador') || roles.includes('Admin');
      const hasOperatorRole = roles.includes('Operador de Logística') || roles.includes('Operador');
      const isExplicitClient = name.includes('cliente') || email.includes('cliente') || roles.includes('Cliente') || roles.includes('Customer');

      if (isExplicitClient) {
        this.isAdmin = false;
        this.isOperator = false;
        this.isCustomer = true;
      } else if (hasAdminRole) {
        this.isAdmin = true;
        this.isOperator = false;
        this.isCustomer = false;
      } else if (hasOperatorRole) {
        this.isAdmin = false;
        this.isOperator = true;
        this.isCustomer = false;
      } else {
        this.isAdmin = false;
        this.isOperator = false;
        this.isCustomer = true;
      }
    } else {
      this.isAdmin = false;
      this.isOperator = false;
      this.isCustomer = true;
    }
  }

  cargarCatalogo() {
    this.http.get<any>(`${environment.apiUrl}/catalog`).subscribe({
      next: (res) => this.procesarRespuestaCatalogo(res),
      error: () => {
        this.http.get<any>(`${environment.apiUrl}/catalog/products`).subscribe({
          next: (resProducts) => this.procesarRespuestaCatalogo(resProducts),
          error: (err) => console.error('Error cargando catálogo:', err)
        });
      }
    });
  }

  procesarRespuestaCatalogo(res: any) {
    if (Array.isArray(res)) {
      this.productos = res;
    } else if (res && Array.isArray(res.content)) {
      this.productos = res.content;
    } else if (res && Array.isArray(res.items)) {
      this.productos = res.items;
    } else {
      this.productos = [];
    }

    if (this.paginaActual > this.totalPaginas) {
      this.paginaActual = 1;
    }

    this.sincronizarCarrito();

    if (this.productoPendiente !== null) {
      const destino = this.productos.find(x => Number(x.id) === this.productoPendiente);
      this.productoPendiente = null;
      if (destino) this.abrirDetalle(destino);
    }
  }

  /** Ajusta el carrito a la realidad del inventario (producto eliminado, stock reducido o agotado). */
  private sincronizarCarrito() {
    if (!this.isCustomer) return;
    for (const linea of [...this.cart.lineas]) {
      const prod = this.productos.find(x => Number(x.id) === linea.productId);
      const stock = prod ? this.getStock(prod) : 0;
      if (!prod || stock === 0) {
        this.cart.quitar(linea.productId);
      } else {
        linea.stock = stock;
        linea.precio = Number(prod.precio ?? prod.price ?? linea.precio);
        if (linea.cantidad > stock) this.cart.cambiarCantidad(linea.productId, stock - linea.cantidad);
      }
    }
  }

  getStock(p: any): number {
    return Number(p.stock !== undefined ? p.stock : (p.inventory !== undefined ? p.inventory : 0));
  }

  get productosFiltrados() {
    return this.productos.filter(p => {
      const nombre = (p.nombre || p.name || '').toLowerCase();
      const idStr = String(p.id || '');
      const textoMatch = !this.filtroTexto || nombre.includes(this.filtroTexto.toLowerCase()) || idStr.includes(this.filtroTexto);

      const stockActual = this.getStock(p);

      let disponibilidadMatch = true;
      if (this.filtroDisponibilidad === 'disponible') {
        disponibilidadMatch = (stockActual >= 10);
      } else if (this.filtroDisponibilidad === 'bajo') {
        disponibilidadMatch = (stockActual > 0 && stockActual < 10);
      } else if (this.filtroDisponibilidad === 'agotado') {
        disponibilidadMatch = (stockActual === 0);
      }

      const categoriaMatch = !this.categoriaFiltro || this.imgs.categoria(p).etiqueta === this.categoriaFiltro;

      return textoMatch && disponibilidadMatch && categoriaMatch;
    });
  }

  get categoriasLista(): { nombre: string; cantidad: number }[] {
    const mapa = new Map<string, number>();
    for (const p of this.productos) {
      const c = this.imgs.categoria(p).etiqueta;
      mapa.set(c, (mapa.get(c) || 0) + 1);
    }
    return [...mapa.entries()].map(([nombre, cantidad]) => ({ nombre, cantidad })).sort((a, b) => b.cantidad - a.cantidad);
  }

  seleccionarCategoria(nombre: string): void {
    this.categoriaFiltro = this.categoriaFiltro === nombre ? '' : nombre;
    this.paginaActual = 1;
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { categoria: this.categoriaFiltro || null, producto: null },
      queryParamsHandling: 'merge',
      replaceUrl: true
    });
  }

  // Getters y controles de paginación (10 por página)
  get totalProductos(): number {
    return this.productosFiltrados.length;
  }

  get totalPaginas(): number {
    return Math.max(1, Math.ceil(this.totalProductos / this.itemsPorPagina));
  }

  get paginasArray(): number[] {
    return Array.from({ length: this.totalPaginas }, (_, i) => i + 1);
  }

  get productosPaginados(): any[] {
    const paginaSegura = Math.min(this.paginaActual, this.totalPaginas);
    const inicio = (paginaSegura - 1) * this.itemsPorPagina;
    return this.productosFiltrados.slice(inicio, inicio + this.itemsPorPagina);
  }

  get indiceInicio(): number {
    if (this.totalProductos === 0) return 0;
    const paginaSegura = Math.min(this.paginaActual, this.totalPaginas);
    return (paginaSegura - 1) * this.itemsPorPagina + 1;
  }

  get indiceFin(): number {
    const paginaSegura = Math.min(this.paginaActual, this.totalPaginas);
    return Math.min(paginaSegura * this.itemsPorPagina, this.totalProductos);
  }

  cambiarPagina(pagina: number): void {
    if (pagina >= 1 && pagina <= this.totalPaginas) {
      this.paginaActual = pagina;
    }
  }

  onFiltroChange(): void {
    this.paginaActual = 1;
  }

  cambiarVista(vista: 'tarjetas' | 'tabla'): void {
    this.vista = vista;
    this.paginaActual = 1;
  }

  abrirDetalle(p: any): void {
    this.productoDetalle = p;
    this.imagenActiva = 0;
    this.cantidadDetalle = 1;
  }

  cerrarDetalle(): void {
    this.productoDetalle = null;
  }

  estadoStock(p: any): { texto: string; fondo: string; color: string } {
    const stock = this.getStock(p);
    if (stock === 0) return { texto: 'Agotado', fondo: '#fef2f2', color: '#dc2626' };
    if (stock < 10) return { texto: 'Bajo Stock', fondo: '#fffbeb', color: '#d97706' };
    return { texto: 'Disponible', fondo: '#ecfdf5', color: '#059669' };
  }

  nivelStock(p: any): number {
    return Math.min(100, Math.round((this.getStock(p) / 60) * 100));
  }

  // ───────────────────────── Compra (solo Cliente) ─────────────────────────

  precioDe(p: any): number {
    return Number(p.precio ?? p.price ?? 0);
  }

  /** Unidades que todavía se pueden sumar al carrito de este producto. */
  restantes(p: any): number {
    return Math.max(0, this.getStock(p) - this.cart.cantidadDe(p.id));
  }

  agregarAlCarrito(p: any, cantidad: number = 1, abrirCarrito: boolean = false): void {
    if (!this.isCustomer) return;
    const agregadas = this.cart.agregar({
      productId: p.id,
      nombre: p.nombre || p.name,
      precio: this.precioDe(p),
      stock: this.getStock(p),
      imagen: this.imgs.principal(p)
    }, cantidad);

    if (agregadas === 0) {
      this.mostrarNotificacion('Ya tienes en el carrito todo el stock disponible de este producto.');
    } else if (!abrirCarrito) {
      this.mostrarNotificacion(`${agregadas} × ${p.nombre || p.name} agregado al carrito.`);
    }
    if (abrirCarrito) this.carritoAbierto = true;
  }

  cambiarCantidadDetalle(delta: number): void {
    if (!this.productoDetalle) return;
    const max = Math.max(1, this.restantes(this.productoDetalle));
    this.cantidadDetalle = Math.max(1, Math.min(max, this.cantidadDetalle + delta));
  }

  agregarDesdeDetalle(comprarAhora: boolean): void {
    if (!this.productoDetalle) return;
    this.agregarAlCarrito(this.productoDetalle, this.cantidadDetalle, comprarAhora);
    this.cerrarDetalle();
  }

  abrirCarrito(): void {
    this.errorPedido = '';
    this.carritoAbierto = true;
  }

  cerrarCarrito(): void {
    this.carritoAbierto = false;
  }

  confirmarPedido(): void {
    if (!this.isCustomer || this.enviandoPedido || this.cart.lineas.length === 0) return;
    if (!this.userEmail) {
      this.errorPedido = 'No se pudo identificar tu cuenta. Vuelve a iniciar sesión.';
      return;
    }

    this.enviandoPedido = true;
    this.errorPedido = '';

    const payload = {
      customerId: this.userEmail.trim(),
      total: this.cart.total,
      items: this.cart.lineas.map(l => ({ productId: l.productId, quantity: l.cantidad }))
    };

    this.http.post<any>(`${environment.apiUrl}/orders`, payload).subscribe({
      next: (pedido) => {
        this.enviandoPedido = false;
        this.pedidoCreado = { id: pedido?.id, total: payload.total, unidades: this.cart.cantidadTotal };
        this.cart.vaciar();
        this.carritoAbierto = false;
        this.cargarCatalogo();
      },
      error: (err) => {
        console.error('Error al crear pedido:', err);
        this.enviandoPedido = false;
        this.errorPedido = 'No pudimos crear tu pedido. Tu carrito sigue intacto: intenta de nuevo en unos segundos.';
      }
    });
  }

  irAMisPedidos(): void {
    this.pedidoCreado = null;
    this.router.navigate(['/orders']);
  }

  seguirComprando(): void {
    this.pedidoCreado = null;
  }

  abrirModalNuevo() {
    if (!this.isAdmin) return;
    this.modoEdicion = false;
    this.productoActual = { id: null, nombre: '', precio: 0, stock: 0, estado: 'DISPONIBLE' };
    this.mostrarModal = true;
  }

  abrirModalEditar(prod: any) {
    if (!this.isAdmin) return;
    this.modoEdicion = true;
    this.productoActual = { ...prod };
    this.mostrarModal = true;
  }

  cerrarModal() {
    this.mostrarModal = false;
  }

  guardarProducto() {
    if (!this.isAdmin) return;
    const id = this.productoActual.id;
    if (this.modoEdicion) {
      this.http.put(`${environment.apiUrl}/catalog/${id}`, this.productoActual).subscribe({
        next: () => {
          this.cargarCatalogo();
          this.cerrarModal();
          this.mostrarNotificacion('Producto actualizado exitosamente.');
        },
        error: () => {
          this.http.put(`${environment.apiUrl}/catalog/products/${id}`, this.productoActual).subscribe({
            next: () => {
              this.cargarCatalogo();
              this.cerrarModal();
              this.mostrarNotificacion('Producto actualizado exitosamente.');
            },
            error: (err) => console.error('Error actualizando producto:', err)
          });
        }
      });
    } else {
      this.http.post(`${environment.apiUrl}/catalog`, this.productoActual).subscribe({
        next: () => {
          this.cargarCatalogo();
          this.cerrarModal();
          this.mostrarNotificacion('Producto creado exitosamente.');
        },
        error: () => {
          this.http.post(`${environment.apiUrl}/catalog/products`, this.productoActual).subscribe({
            next: () => {
              this.cargarCatalogo();
              this.cerrarModal();
              this.mostrarNotificacion('Producto creado exitosamente.');
            },
            error: (err) => console.error('Error creando producto:', err)
          });
        }
      });
    }
  }

  prepararEliminacion(producto: any) {
    if (!this.isAdmin) return;
    this.productoAEliminar = producto;
  }

  cancelarEliminacion() {
    this.productoAEliminar = null;
  }

  confirmarEliminacion() {
    if (!this.productoAEliminar) return;

    const id = this.productoAEliminar.id;
    this.http.delete(`${environment.apiUrl}/catalog/${id}`).subscribe({
      next: () => {
        this.productoAEliminar = null;
        this.cargarCatalogo();
        this.mostrarNotificacion('Producto eliminado exitosamente.');
      },
      error: () => {
        this.http.delete(`${environment.apiUrl}/catalog/products/${id}`).subscribe({
          next: () => {
            this.productoAEliminar = null;
            this.cargarCatalogo();
            this.mostrarNotificacion('Producto eliminado exitosamente.');
          },
          error: () => {
            this.http.delete(`${environment.apiUrl}/products/${id}`).subscribe({
              next: () => {
                this.productoAEliminar = null;
                this.cargarCatalogo();
                this.mostrarNotificacion('Producto eliminado exitosamente.');
              },
              error: (err3) => {
                console.error('Error eliminando producto:', err3);
                this.productoAEliminar = null;
              }
            });
          }
        });
      }
    });
  }
}