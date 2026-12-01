import { HelpTopic } from 'ui';

/** Spec 014: textos de ayuda de Suppliers. Editar aquí sin tocar las pantallas. */
export const SUPPLIERS_HELP: Record<string, HelpTopic> = {
  home: {
    title: 'Inicio',
    steps: [
      'Aquí ves lo que tus clientes te piden en Sonder.',
      'Los números de arriba te dicen cuántas solicitudes de cotización y órdenes tienes pendientes.',
      'Las empresas te encuentran por las categorías de tu perfil.',
    ],
    next: 'Revisa si tienes solicitudes de cotización por responder.',
  },
  rfqs: {
    title: 'Solicitudes de cotización',
    steps: [
      'Una empresa te pide precio por varios artículos.',
      'Cada solicitud tiene una fecha límite para responder.',
      'Ábrela para ver qué necesitan y mandar tu cotización.',
    ],
    next: 'Responde primero las que cierran más pronto.',
  },
  quote: {
    title: 'Cotizar',
    steps: [
      'Escribe tu precio por unidad de cada artículo. El total se calcula solo.',
      'Indica en cuántos días entregas y cómo se te paga.',
      'Pon hasta qué fecha respetas el precio (vigencia).',
      'Envía. La empresa compara tu cotización con otras y te avisa si te elige.',
    ],
    next: 'Si no puedes cotizar, usa "No participar" para que la empresa lo sepa.',
  },
  orders: {
    title: 'Órdenes de compra',
    steps: [
      'Si una empresa te eligió, te llega una orden de compra.',
      'Acéptala, márcala "En proceso" cuando la prepares y "Entregada" cuando la entregues.',
      'La empresa registra lo que recibió.',
    ],
    next: 'Acepta las órdenes nuevas para que la empresa sepa que vas en camino.',
  },
  invitations: {
    title: 'Empresas',
    steps: [
      'Aquí están las empresas que quieren trabajar contigo.',
      'Acepta una invitación para poder recibir sus solicitudes de cotización.',
      'Si no te interesa, recházala. La empresa puede invitarte otra vez después.',
    ],
    next: 'Revisa las invitaciones pendientes.',
  },
  profile: {
    title: 'Perfil',
    steps: [
      'Estos son los datos que ven las empresas.',
      'Las categorías ayudan a que te encuentren en el directorio.',
      'Si una empresa te dio de alta, revisa que sus datos sean correctos.',
    ],
    next: 'Revisa que tu correo, teléfono y categorías estén al día.',
  },
};
