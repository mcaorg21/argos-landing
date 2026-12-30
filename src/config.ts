// Tudo o que provavelmente muda sem mexer no layout: endereço, WhatsApp, textos-chave e números.

export const SITE = {
  // Domínio de publicação (URL canônica e Open Graph). Trocar quando o domínio for definido.
  url: 'https://argos.diascosta.adv.br',
  titulo: 'Argos · Inteligência no contencioso | Dias Costa Advogados',
  descricao:
    'Tecnologia e estratégia para decidir onde atuar. Decisões judiciais lidas por inteligência artificial e cruzadas com o conhecimento do Núcleo Estratégico do Dias Costa.',
};

// Mesmo número do site institucional (diascosta.adv.br).
const WHATSAPP_NUMERO = '553131911993';
const WHATSAPP_MENSAGEM = 'Oi, quero conhecer o Argos';
export const WHATSAPP = `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(WHATSAPP_MENSAGEM)}`;

export const ACESSO_CLIENTES = 'https://www.diascosta.adv.br/argos/acesso';
export const SITE_ESCRITORIO = 'https://www.diascosta.adv.br';

// Números públicos. Para tirar um deles da página, basta apagar a linha; para tirar a faixa toda, deixar a lista vazia.
export const NUMEROS: { valor: string; rotulo: string }[] = [
  { valor: '+2 milhões', rotulo: 'decisões judiciais lidas por inteligência artificial' },
  { valor: '+45 milhões', rotulo: 'publicações na base' },
  { valor: '+70', rotulo: 'instituições monitoradas' },
];

export const ENTREGAS = [
  { titulo: 'Quem decide', texto: 'O perfil de cada julgador, comarca e tribunal: como decidem, quanto condenam e onde vale despachar.' },
  { titulo: 'Onde está o risco', texto: 'Êxito, condenações e exposição da carteira por produto e por região, comparados com o setor.' },
  { titulo: 'Onde atuar', texto: 'O Direcionador estratégico: as prioridades do período em um relatório de até duas páginas.' },
];

export const PASSOS = [
  { titulo: 'Leitura', texto: 'Cada decisão publicada é lida por inteligência artificial: resultado, valores de condenação, juízo e padrões de atuação.' },
  { titulo: 'Cruzamento', texto: 'As decisões são cruzadas com o conhecimento do Núcleo Estratégico do escritório sobre o contencioso de massa.' },
  { titulo: 'Direcionamento', texto: 'O resultado vira prioridade: onde despachar, quais comarcas e produtos atacar e que medidas adotar.' },
];
