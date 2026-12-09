import { Injectable } from '@angular/core';

export interface CategoriaProducto {
  clave: string;
  etiqueta: string;
  descripcion: string;
}

/**
 * Resuelve las fotos de un producto del catálogo.
 * Las fotos viven en /public/products con el nombre <clave>-<n>.jpg (formato 4:3, fondo blanco). La clave se deduce del nombre
 * del producto; si un producto no tiene fotos se muestra products/placeholder.svg. Para agregar fotos de un producto nuevo:
 * copiar los archivos a /public/products y registrar una regla en `fotos`.
 */
@Injectable({ providedIn: 'root' })
export class ProductImageService {
  readonly vistas = ['Foto 1', 'Foto 2', 'Foto 3', 'Foto 4'];
  readonly placeholder = 'products/placeholder.svg';

  private readonly categorias: Record<string, CategoriaProducto> = {
    laptop:     { clave: 'laptop',     etiqueta: 'Computación',    descripcion: 'Equipo portátil de alto rendimiento para trabajo en terreno y oficina.' },
    monitor:    { clave: 'monitor',    etiqueta: 'Computación',    descripcion: 'Pantalla de gran formato para centros de control y puestos de trabajo.' },
    keyboard:   { clave: 'keyboard',   etiqueta: 'Periféricos',    descripcion: 'Teclado de escritura cómoda y precisa para uso intensivo.' },
    mouse:      { clave: 'mouse',      etiqueta: 'Periféricos',    descripcion: 'Mouse ergonómico inalámbrico con seguimiento de alta precisión.' },
    headphones: { clave: 'headphones', etiqueta: 'Audio',          descripcion: 'Audífonos con cancelación de ruido para concentración y videollamadas.' },
    hub:        { clave: 'hub',        etiqueta: 'Conectividad',   descripcion: 'Hub multipuerto para ampliar la conectividad del equipo.' },
    chair:      { clave: 'chair',      etiqueta: 'Mobiliario',     descripcion: 'Silla ergonómica con soporte lumbar para jornadas prolongadas.' },
    desk:       { clave: 'desk',       etiqueta: 'Mobiliario',     descripcion: 'Escritorio de altura regulable para puestos de trabajo flexibles.' },
    ssd:        { clave: 'ssd',        etiqueta: 'Almacenamiento', descripcion: 'Unidad de estado sólido externa, rápida y resistente a golpes.' },
    webcam:     { clave: 'webcam',     etiqueta: 'Video',          descripcion: 'Cámara web de alta resolución para reuniones y monitoreo.' },
    tablet:     { clave: 'tablet',     etiqueta: 'Computación',    descripcion: 'Tablet ligera para inventarios, checklists y firma de entregas.' },
    printer:    { clave: 'printer',    etiqueta: 'Impresión',      descripcion: 'Impresora multifuncional para guías de despacho y documentos.' },
    microphone: { clave: 'microphone', etiqueta: 'Audio',          descripcion: 'Micrófono USB de calidad de estudio para comunicaciones y grabación.' },
    dock:       { clave: 'dock',       etiqueta: 'Conectividad',   descripcion: 'Estación de acoplamiento con múltiples puertos y carga del equipo.' },
    router:     { clave: 'router',     etiqueta: 'Redes',          descripcion: 'Sistema de red Wi-Fi mesh para cobertura estable en bodegas y oficinas.' },
    generic:    { clave: 'generic',    etiqueta: 'General',        descripcion: 'Producto del catálogo corporativo.' }
  };

  private readonly reglas: Array<[RegExp, string]> = [
    [/dock/, 'dock'],
    [/\bhub\b/, 'hub'],
    [/macbook|laptop|notebook|portatil/, 'laptop'],
    [/monitor|pantalla/, 'monitor'],
    [/teclado|keyboard/, 'keyboard'],
    [/mouse|raton/, 'mouse'],
    [/audifon|auricular|headphone|headset/, 'headphones'],
    [/silla|chair|sillon/, 'chair'],
    [/escritorio|desk|mesa/, 'desk'],
    [/disco|ssd|hdd|pendrive|almacenamiento/, 'ssd'],
    [/camara|webcam/, 'webcam'],
    [/tablet|ipad/, 'tablet'],
    [/impresora|printer/, 'printer'],
    [/microf|microphone|\bmic\b/, 'microphone'],
    [/router|wi-?fi|mesh|modem/, 'router']
  ];

  /** [regla sobre el nombre normalizado, clave de archivo, cantidad de fotos] */
  private readonly fotos: Array<[RegExp, string, number]> = [
    [/macbook/, 'macbook', 4],
    [/ultrawide|monitor lg/, 'monitor', 4],
    [/keychron/, 'keyboard', 2],
    [/mx master/, 'mouse', 2],
    [/wh-?1000|sony/, 'sony', 2],
    [/satechi/, 'hub', 2],
    [/herman miller/, 'chair', 2],
    [/flexispot/, 'desk', 2],
    [/samsung/, 'ssd', 2],
    [/brio/, 'webcam', 2],
    [/ipad/, 'ipad', 2],
    [/ecotank/, 'printer', 2],
    [/shure|mv7/, 'microphone', 2],
    [/thunderbolt/, 'dock', 2],
    [/asus/, 'router', 2]
  ];

  private nombreDe(producto: any): string {
    if (typeof producto === 'string') return producto;
    return (producto?.nombre || producto?.name || '') as string;
  }

  categoria(producto: any): CategoriaProducto {
    const nombre = this.nombreDe(producto)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
    for (const [regla, clave] of this.reglas) {
      if (regla.test(nombre)) return this.categorias[clave];
    }
    return this.categorias['generic'];
  }

  private normalizar(producto: any): string {
    return this.nombreDe(producto).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }

  /** Fotos del producto (de 2 a 4). Si no hay fotos registradas devuelve el placeholder. */
  imagenes(producto: any): string[] {
    const nombre = this.normalizar(producto);
    for (const [regla, clave, cantidad] of this.fotos) {
      if (regla.test(nombre)) {
        return Array.from({ length: cantidad }, (_, i) => `products/${clave}-${i + 1}.jpg`);
      }
    }
    return [this.placeholder];
  }

  /** Foto principal. */
  principal(producto: any): string {
    return this.imagenes(producto)[0];
  }

  /** Código interno del producto, ej. PRD-0041. */
  sku(producto: any): string {
    const id = typeof producto === 'object' ? producto?.id : null;
    return id !== null && id !== undefined ? `PRD-${String(id).padStart(4, '0')}` : 'PRD-—';
  }
}
