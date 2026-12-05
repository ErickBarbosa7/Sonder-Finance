import { HelpTopic } from 'ui';

/** Spec 014: textos de ayuda de Business. Editar aquí sin tocar las pantallas. */
export const BUSINESS_HELP: Record<string, HelpTopic> = {
  home: {
    title: 'Inicio',
    steps: [
      'Aquí ves lo que está pasando con las compras de tu empresa.',
      'Los números de arriba te dicen cuántas cosas están pendientes.',
      'En "Requiere tu atención" están las tareas que te tocan a ti.',
    ],
    next: 'Abre la primera tarea pendiente. Si no hay ninguna, todo está al día.',
  },
  requests: {
    title: 'Solicitudes',
    steps: [
      'Una solicitud es lo que alguien de tu empresa necesita comprar.',
      'Los empleados las crean desde la app del celular. Compras también puede capturarlas con "Nueva solicitud".',
      'Cada solicitud muestra su estado: pendiente, aprobada, en cotización, pedida o completada.',
      'Da clic en una para ver los artículos y su historial.',
    ],
    next: 'Usa los filtros de arriba para encontrar una solicitud por estado o por nombre.',
  },
  new_request: {
    title: 'Nueva solicitud',
    steps: [
      'Úsala cuando alguien te pide algo en persona, por teléfono o por correo.',
      'Indica quién lo pidió: tú, alguien de la empresa o escribe su nombre.',
      'Agrega cada artículo con su cantidad. El precio estimado es opcional, pero ayuda a decidir.',
      'Al enviarla, un administrador la aprueba. Después ya puedes pedir cotizaciones.',
    ],
    next: 'Llena el formulario y da clic en "Enviar a aprobación".',
  },
  approvals: {
    title: 'Aprobaciones',
    steps: [
      'Aquí llegan las solicitudes que esperan tu respuesta.',
      'Revisa qué se pide, cuánto se estima gastar y para cuándo.',
      'Aprueba si está bien. Si no, rechaza y escribe el motivo: quien la pidió lo verá.',
      'Si falta información, pide cambios en lugar de rechazar.',
    ],
    next: 'Empieza por la que lleva más tiempo esperando.',
  },
  rfqs: {
    title: 'Cotizaciones',
    steps: [
      'Para comprar algo aprobado, primero pides precios a varios proveedores. Eso es una solicitud de cotización.',
      'Elige la solicitud aprobada, los proveedores y la fecha límite para responder.',
      'Los proveedores reciben un aviso y mandan su precio.',
      'Cuando respondan, abre la solicitud de cotización para compararlas.',
    ],
    next: 'Da clic en "Nueva solicitud de cotización" para pedir precios.',
  },
  comparison: {
    title: 'Comparar cotizaciones',
    steps: [
      'Arriba ves cuál cotización es la más barata y cuál entrega más rápido.',
      'Las barras te ayudan a comparar de un vistazo. La línea punteada es lo que se estimó gastar.',
      'En la tabla revisa también cómo se paga y hasta cuándo vale el precio.',
      'Si quieres ver el precio de cada artículo, abre la fila con la flecha.',
      'Elige con el botón "Elegir". Sonder no elige por ti.',
    ],
    next: 'Cuando elijas, genera la orden de compra para que el proveedor surta.',
  },
  orders: {
    title: 'Órdenes de compra',
    steps: [
      'Una orden de compra es el pedido formal al proveedor que elegiste.',
      'El proveedor la acepta, la prepara y avisa cuando la entrega.',
      'El estado de cada orden te dice en qué va.',
    ],
    next: 'Cuando llegue lo que pediste, registra la recepción.',
  },
  receipts: {
    title: 'Recepciones',
    steps: [
      'Aquí están las órdenes que esperan llegar.',
      'Cuando llegue algo, abre la orden y anota cuánto recibiste de cada artículo.',
      'Si llegó solo una parte, la orden sigue abierta hasta que llegue lo demás.',
    ],
    next: 'Abre la orden que acaba de llegar y registra lo recibido.',
  },
  suppliers: {
    title: 'Proveedores',
    steps: [
      '"Mis proveedores" son con los que ya trabaja tu empresa.',
      'Con "Nuevo proveedor" das de alta a uno que ya conoces. Si le das acceso, creamos su cuenta y le llega un correo para entrar.',
      'En "Directorio Sonder" puedes buscar proveedores nuevos e invitarlos.',
      'Solo puedes pedir cotizaciones a proveedores activos.',
    ],
    next: 'Agrega a los proveedores con los que ya trabajas.',
  },
  users: {
    title: 'Usuarios',
    steps: [
      'Administrador: configura la empresa y aprueba solicitudes.',
      'Comprador: pide cotizaciones, elige proveedor, hace pedidos y registra lo que llega.',
      'Solicitante: pide lo que necesita desde el celular.',
      'Una persona puede tener más de un rol.',
    ],
    next: 'Invita a tu equipo con "Invitar usuario". Les llega un correo para crear su contraseña.',
  },
  departments: {
    title: 'Departamentos',
    steps: [
      'Los departamentos agrupan a las personas de tu empresa.',
      'Sirven para saber de qué área viene cada solicitud.',
      'Cada usuario pertenece a un departamento; lo eliges en Usuarios.',
    ],
    next: 'Crea los departamentos de tu empresa y asígnalos en Usuarios.',
  },
};
