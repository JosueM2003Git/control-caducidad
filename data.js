// Datos de muestra — relativos a la fecha actual para que siempre sean relevantes
function daysFromToday(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().split('T')[0];
}

const SAMPLE_PRODUCTS = [
  {
    id: 'P001',
    nombre: 'Yogurt Natural Toni x500g',
    codigo: '7750012341001',
    categoria: 'Lácteos',
    departamento: 'Frescos',
    fechaVencimiento: daysFromToday(3),
    cantidad: 18,
    precioOriginal: 2.85,
    estado: 'rebaja_rechazada',
    registradoPor: 'María Salazar',
    fechaRegistro: daysFromToday(-12),
    observaciones: 'Producto sin rotación en góndola desde hace 5 días.',
    rebajas: [{
      id: 'R001', porcentaje: 40, precioRebajado: 1.71,
      motivo: 'Producto por vencer, requiere salida urgente.',
      solicitadoPor: 'María Salazar', fechaSolicitud: daysFromToday(-8),
      decision: 'rechazada', aprobadoPor: 'Jorge Pérez',
      fechaDecision: daysFromToday(-6), motivoRechazo: 'Margen mínimo no permite ese descuento en este período.'
    }]
  },
  {
    id: 'P002',
    nombre: 'Queso Fresco La Holandesa 250g',
    codigo: '7750099872003',
    categoria: 'Lácteos',
    departamento: 'Frescos',
    fechaVencimiento: daysFromToday(4),
    cantidad: 12,
    precioOriginal: 3.50,
    estado: 'rebaja_solicitada',
    registradoPor: 'Carlos Mendoza',
    fechaRegistro: daysFromToday(-11),
    observaciones: '',
    rebajas: [{
      id: 'R002', porcentaje: 30, precioRebajado: 2.45,
      motivo: 'Quedan 4 días, necesitamos liquidar stock.',
      solicitadoPor: 'Carlos Mendoza', fechaSolicitud: daysFromToday(-2),
      decision: 'pendiente', aprobadoPor: '', fechaDecision: '', motivoRechazo: ''
    }]
  },
  {
    id: 'P003',
    nombre: 'Pan de Molde Bimbo Integral',
    codigo: '7501030479201',
    categoria: 'Panadería y Repostería',
    departamento: 'Panadería',
    fechaVencimiento: daysFromToday(5),
    cantidad: 30,
    precioOriginal: 2.20,
    estado: 'activo',
    registradoPor: 'Ana Torres',
    fechaRegistro: daysFromToday(-10),
    observaciones: 'Alto stock sin movimiento.',
    rebajas: []
  },
  {
    id: 'P004',
    nombre: 'Pollo Entero Congelado 1.5kg',
    codigo: '7750087653004',
    categoria: 'Carnes y Embutidos',
    departamento: 'Congelados',
    fechaVencimiento: daysFromToday(7),
    cantidad: 25,
    precioOriginal: 8.90,
    estado: 'rebaja_aprobada',
    registradoPor: 'Luis Ramírez',
    fechaRegistro: daysFromToday(-8),
    observaciones: '',
    rebajas: [{
      id: 'R003', porcentaje: 25, precioRebajado: 6.68,
      motivo: 'Producto cercano a vencer, baja rotación.',
      solicitadoPor: 'Luis Ramírez', fechaSolicitud: daysFromToday(-5),
      decision: 'aprobada', aprobadoPor: 'Dpto. Pérdidas',
      fechaDecision: daysFromToday(-3), motivoRechazo: ''
    }]
  },
  {
    id: 'P005',
    nombre: 'Leche Entera Pasteurizad La Lechera 1L',
    codigo: '7501055312005',
    categoria: 'Lácteos',
    departamento: 'Frescos',
    fechaVencimiento: daysFromToday(9),
    cantidad: 48,
    precioOriginal: 1.75,
    estado: 'activo',
    registradoPor: 'María Salazar',
    fechaRegistro: daysFromToday(-6),
    observaciones: '',
    rebajas: []
  },
  {
    id: 'P006',
    nombre: 'Salchichas Frankfurt Plumrose 500g',
    codigo: '7750043218006',
    categoria: 'Carnes y Embutidos',
    departamento: 'Frescos',
    fechaVencimiento: daysFromToday(12),
    cantidad: 20,
    precioOriginal: 4.60,
    estado: 'activo',
    registradoPor: 'Carlos Mendoza',
    fechaRegistro: daysFromToday(-3),
    observaciones: '',
    rebajas: []
  },
  {
    id: 'P007',
    nombre: 'Jugo de Naranja Natural 1L',
    codigo: '7750065439007',
    categoria: 'Bebidas',
    departamento: 'Frescos',
    fechaVencimiento: daysFromToday(2),
    cantidad: 8,
    precioOriginal: 3.10,
    estado: 'rebaja_rechazada',
    registradoPor: 'Ana Torres',
    fechaRegistro: daysFromToday(-13),
    observaciones: 'Crítico. Sin acción desde hace semanas.',
    rebajas: [{
      id: 'R004', porcentaje: 50, precioRebajado: 1.55,
      motivo: 'URGENTE: 2 días para vencer, liquidar inmediatamente.',
      solicitadoPor: 'Ana Torres', fechaSolicitud: daysFromToday(-5),
      decision: 'rechazada', aprobadoPor: 'Jorge Pérez',
      fechaDecision: daysFromToday(-4), motivoRechazo: 'En revisión por auditoría interna.'
    }]
  },
  {
    id: 'P008',
    nombre: 'Mantequilla Sin Sal Dos Pinos 200g',
    codigo: '7441001234008',
    categoria: 'Lácteos',
    departamento: 'Frescos',
    fechaVencimiento: daysFromToday(14),
    cantidad: 15,
    precioOriginal: 3.80,
    estado: 'activo',
    registradoPor: 'Luis Ramírez',
    fechaRegistro: daysFromToday(-1),
    observaciones: '',
    rebajas: []
  },
  {
    id: 'P009',
    nombre: 'Jamón de Pierna Americana 400g',
    codigo: '7750021987009',
    categoria: 'Deli / Charcutería',
    departamento: 'Deli',
    fechaVencimiento: daysFromToday(-2),
    cantidad: 6,
    precioOriginal: 5.20,
    estado: 'caducado',
    registradoPor: 'María Salazar',
    fechaRegistro: daysFromToday(-17),
    observaciones: 'Producto caducado sin resolución. Pérdida registrada.',
    rebajas: [{
      id: 'R005', porcentaje: 35, precioRebajado: 3.38,
      motivo: 'Producto próximo a vencer.',
      solicitadoPor: 'María Salazar', fechaSolicitud: daysFromToday(-10),
      decision: 'rechazada', aprobadoPor: 'Dpto. Pérdidas',
      fechaDecision: daysFromToday(-8), motivoRechazo: 'No hay autorización para esa categoría en el período actual.'
    }]
  },
  {
    id: 'P010',
    nombre: 'Crema de Leche Alpina 200ml',
    codigo: '7702088765010',
    categoria: 'Lácteos',
    departamento: 'Frescos',
    fechaVencimiento: daysFromToday(6),
    cantidad: 22,
    precioOriginal: 1.90,
    estado: 'impulsacion',
    registradoPor: 'Carlos Mendoza',
    fechaRegistro: daysFromToday(-9),
    observaciones: 'Producto en impulsación, ubicado en posición preferencial.',
    rebajas: [{
      id: 'R006', porcentaje: 20, precioRebajado: 1.52,
      motivo: 'Baja rotación, requiere impulsación adicional.',
      solicitadoPor: 'Carlos Mendoza', fechaSolicitud: daysFromToday(-6),
      decision: 'aprobada', aprobadoPor: 'Dpto. Pérdidas',
      fechaDecision: daysFromToday(-4), motivoRechazo: ''
    }]
  },
  {
    id: 'P011',
    nombre: 'Atún en Agua Real 160g x3',
    codigo: '7750034512011',
    categoria: 'Conservas',
    departamento: 'Abarrotes',
    fechaVencimiento: daysFromToday(20),
    cantidad: 60,
    precioOriginal: 4.50,
    estado: 'activo',
    registradoPor: 'Ana Torres',
    fechaRegistro: daysFromToday(-10),
    observaciones: '',
    rebajas: []
  },
  {
    id: 'P012',
    nombre: 'Helado Frugos Fresa 1L',
    codigo: '7750098216012',
    categoria: 'Congelados',
    departamento: 'Congelados',
    fechaVencimiento: daysFromToday(-5),
    cantidad: 10,
    precioOriginal: 6.80,
    estado: 'caducado',
    registradoPor: 'Luis Ramírez',
    fechaRegistro: daysFromToday(-20),
    observaciones: 'Caducado. Sin autorización de rebaja recibida a tiempo.',
    rebajas: []
  }
];
