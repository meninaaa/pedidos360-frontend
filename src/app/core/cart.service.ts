import { Injectable } from '@angular/core';

export interface LineaCarrito {
  productId: number;
  nombre: string;
  precio: number;
  cantidad: number;
  stock: number;
  imagen: string;
}

/**
 * Carrito de compra del cliente. Se conserva en sessionStorage para que no se pierda al navegar
 * entre pestañas de la aplicación (se limpia al cerrar la pestaña del navegador).
 */
@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly clave = 'pedidos360.carrito';
  lineas: LineaCarrito[] = [];

  constructor() {
    try {
      const guardado = sessionStorage.getItem(this.clave);
      if (guardado) {
        const datos = JSON.parse(guardado);
        if (Array.isArray(datos)) this.lineas = datos;
      }
    } catch {
      this.lineas = [];
    }
  }

  get cantidadTotal(): number {
    return this.lineas.reduce((acc, l) => acc + l.cantidad, 0);
  }

  get total(): number {
    return this.lineas.reduce((acc, l) => acc + l.precio * l.cantidad, 0);
  }

  /** El precio del catálogo ya incluye IVA: se desglosa el neto igual que en Gestión de Pedidos. */
  get neto(): number {
    return Math.round(this.total / 1.19);
  }

  get iva(): number {
    return this.total - this.neto;
  }

  cantidadDe(productId: number): number {
    return this.lineas.find(l => l.productId === productId)?.cantidad ?? 0;
  }

  /** Agrega unidades sin superar el stock. Devuelve las unidades realmente agregadas. */
  agregar(linea: Omit<LineaCarrito, 'cantidad'>, cantidad: number): number {
    const existente = this.lineas.find(l => l.productId === linea.productId);
    const actual = existente?.cantidad ?? 0;
    const permitido = Math.max(0, Math.min(cantidad, linea.stock - actual));
    if (permitido === 0) return 0;

    if (existente) {
      existente.cantidad += permitido;
      existente.stock = linea.stock;
      existente.precio = linea.precio;
    } else {
      this.lineas.push({ ...linea, cantidad: permitido });
    }
    this.guardar();
    return permitido;
  }

  cambiarCantidad(productId: number, delta: number): void {
    const linea = this.lineas.find(l => l.productId === productId);
    if (!linea) return;
    linea.cantidad = Math.max(1, Math.min(linea.stock, linea.cantidad + delta));
    this.guardar();
  }

  quitar(productId: number): void {
    this.lineas = this.lineas.filter(l => l.productId !== productId);
    this.guardar();
  }

  vaciar(): void {
    this.lineas = [];
    this.guardar();
  }

  private guardar(): void {
    try {
      sessionStorage.setItem(this.clave, JSON.stringify(this.lineas));
    } catch {
      /* sin almacenamiento: el carrito vive solo en memoria */
    }
  }
}
