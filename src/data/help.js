// ============================================================
// /help — neighbors ask for yard help (the QR code on the yard
// help cards points here). English and Spanish, side by side:
// edit both when the wording changes.
// ============================================================

export const helpTypes = [
  { key: 'mowing', en: 'Mowing and edging', es: 'Cortar el césped y bordear' },
  { key: 'trimming', en: 'Weeding and trimming', es: 'Quitar maleza y podar' },
  { key: 'debris', en: 'Hauling brush and debris', es: 'Sacar ramas y escombros' },
  { key: 'other', en: 'Something else', es: 'Otra cosa' },
];

export const heardFromOptions = [
  { key: '', en: 'Choose one', es: 'Elija una opción' },
  { key: 'code_enforcement', en: 'City code enforcement', es: 'Código de la ciudad (code enforcement)' },
  { key: 'church', en: 'A church', es: 'Una iglesia' },
  { key: 'neighbor', en: 'A friend or neighbor', es: 'Un amigo o vecino' },
  { key: 'other', en: 'Somewhere else', es: 'Otro lugar' },
];

export const helpCopy = {
  en: {
    switchLabel: 'En español',
    label: 'Yard help · Titusville',
    titleStart: 'Need a hand with your',
    titleGold: 'yard',
    titleEnd: '?',
    sub:
      'Volunteers from churches across Titusville come out together, usually on a Saturday, to mow, trim and haul for neighbors who could use a hand.',
    noteHeading: 'Before you sign up',
    note:
      "This puts your name on our list. It isn't a promise. Help depends on how many volunteers we have and when, and we look at needs in order of urgency. If we're able to help, someone from Church in the City will reach out to plan a day.",
    stepsHeading: 'How it works',
    steps: [
      { title: 'Put your name on the list', body: 'It takes about two minutes.' },
      { title: 'We look over each request', body: 'We may ask to stop by and see the yard first.' },
      { title: 'We reach out', body: "If we can help, we'll call, text or email to pick a day." },
    ],
    formHeading: 'Put your name on the list',
    name: 'Your name',
    namePlaceholder: 'First and last',
    phone: 'Phone',
    phonePlaceholder: '(321) 555-0142',
    email: 'Email',
    emailPlaceholder: 'you@example.com',
    contactHint: 'A phone number or an email, so we can reach you.',
    address: 'Street address',
    addressPlaceholder: '123 Main St, Titusville',
    addressHint: 'So we know where the yard is.',
    types: 'What could you use help with?',
    details: 'Anything we should know?',
    detailsPlaceholder: 'A fence that is down, a large tree limb, a dog in the yard…',
    bestTime: 'Best time to reach you (optional)',
    bestTimePlaceholder: 'Weekday evenings',
    heardFrom: 'How did you hear about us? (optional)',
    privacy:
      "Only the Church in the City team sees this. We won't share it or add you to a mailing list.",
    submit: 'Put me on the list',
    sending: 'Sending…',
    needContact: 'Please add a phone number or an email.',
    needName: 'Please add your name.',
    needAddress: 'Please add the street address.',
    doneHeading: "You're on the list.",
    doneBody:
      "Thank you. We'll look over your request and reach out if we're able to help. It may take a little while.",
    doneContact: 'If something changes, email',
    error: "That didn't go through. Please try again in a moment, or email",
  },
  es: {
    switchLabel: 'In English',
    label: 'Ayuda con el patio · Titusville',
    titleStart: '¿Necesita una mano con su',
    titleGold: 'patio',
    titleEnd: '?',
    sub:
      'Voluntarios de iglesias de Titusville salen juntos, casi siempre un sábado, a cortar, podar y limpiar para vecinos que necesitan una mano.',
    noteHeading: 'Antes de anotarse',
    note:
      'Esto pone su nombre en nuestra lista. No es una promesa. La ayuda depende de cuántos voluntarios tengamos y cuándo, y atendemos primero las necesidades más urgentes. Si podemos ayudar, alguien de Church in the City se comunicará con usted para planear un día.',
    stepsHeading: 'Cómo funciona',
    steps: [
      { title: 'Anote su nombre en la lista', body: 'Toma unos dos minutos.' },
      { title: 'Revisamos cada solicitud', body: 'Puede que le pidamos pasar a ver el patio primero.' },
      { title: 'Nos comunicamos', body: 'Si podemos ayudar, le llamaremos, le enviaremos un texto o un correo para escoger un día.' },
    ],
    formHeading: 'Anote su nombre en la lista',
    name: 'Su nombre',
    namePlaceholder: 'Nombre y apellido',
    phone: 'Teléfono',
    phonePlaceholder: '(321) 555-0142',
    email: 'Correo electrónico',
    emailPlaceholder: 'usted@ejemplo.com',
    contactHint: 'Un teléfono o un correo, para poder comunicarnos con usted.',
    address: 'Dirección',
    addressPlaceholder: '123 Main St, Titusville',
    addressHint: 'Para saber dónde está el patio.',
    types: '¿Con qué le podemos ayudar?',
    details: '¿Algo que debamos saber?',
    detailsPlaceholder: 'Una cerca caída, una rama grande, un perro en el patio…',
    bestTime: 'Mejor hora para comunicarnos (opcional)',
    bestTimePlaceholder: 'Entre semana por la tarde',
    heardFrom: '¿Cómo supo de nosotros? (opcional)',
    privacy:
      'Solo el equipo de Church in the City ve esta información. No la compartimos ni le añadimos a una lista de correo.',
    submit: 'Anotarme en la lista',
    sending: 'Enviando…',
    needContact: 'Por favor añada un teléfono o un correo.',
    needName: 'Por favor añada su nombre.',
    needAddress: 'Por favor añada la dirección.',
    doneHeading: 'Ya está en la lista.',
    doneBody:
      'Gracias. Revisaremos su solicitud y nos comunicaremos si podemos ayudar. Puede tomar un poco de tiempo.',
    doneContact: 'Si algo cambia, escriba a',
    error: 'No se pudo enviar. Por favor intente de nuevo en un momento, o escriba a',
  },
};
