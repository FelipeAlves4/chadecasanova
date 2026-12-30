// Dados fictícios, usados só no emulador local. Nada daqui vai para produção.
const photo = (id, width) => `https://images.unsplash.com/photo-${id}?w=${width}&q=75&auto=format&fit=crop`;

export const DEMO_ADMIN = { uid: 'demo-admin', email: 'anfitria@example.com', password: 'casanova123' };
/** Conta autenticada, mas fora da coleção admins. */
export const DEMO_OUTSIDER = { uid: 'demo-outsider', email: 'visitante@example.com', password: 'casanova123' };

export const DEMO_EVENT = {
  hosts: 'Marina e Rafael',
  title: 'Chá de casa nova',
  message:
    'As caixas já estão quase todas abertas e a casa está pronta para receber vocês. Escolha um presente da lista, deixe seu nome e venha comemorar com a gente.',
  date: '2027-03-20',
  coverImageUrl: photo('1583847268964-b28dc8f51f92', 1200),
};

const gift = (name, category, extra = {}) => ({
  name,
  category,
  description: '',
  imageUrl: null,
  purchaseUrl: null,
  reservedBy: null,
  ...extra,
});

export const DEMO_GIFTS = [
  gift('Cafeteira', 'Eletrodomésticos', {
    description: 'De preferência 110 V.',
    imageUrl: photo('1570222094114-d054a817e56b', 800),
    purchaseUrl: 'https://example.com/cafeteira',
  }),
  gift('Jogo de panelas', 'Cozinha', {
    description: 'Antiaderente, se puder.',
    imageUrl: photo('1590794056226-79ef3a8147e1', 800),
    reservedBy: 'Tia Lúcia',
  }),
  gift('Jogo de cama', 'Cama e banho', {
    description: 'Tamanho queen, em cores claras.',
    imageUrl: photo('1522771739844-6a9f6d5f14af', 800),
  }),
  gift('Air fryer', 'Eletrodomésticos', { purchaseUrl: 'https://example.com/air-fryer' }),
  gift('Jogo de copos', 'Mesa posta', { imageUrl: photo('1610701596007-11502861dcfa', 800) }),
  gift('Liquidificador', 'Eletrodomésticos', {
    imageUrl: photo('1585515320310-259814833e62', 800),
    reservedBy: 'João Pedro e Camila',
  }),
  gift('Jogo de pratos', 'Mesa posta', { description: 'Para seis pessoas.' }),
  gift('Talheres', 'Mesa posta'),
  gift('Jogo de toalhas', 'Cama e banho', { description: 'Banho e rosto.' }),
  gift('Sanduicheira', 'Eletrodomésticos'),
  gift('Assadeiras', 'Cozinha'),
  gift('Utensílios de cozinha', 'Cozinha', { imageUrl: photo('1593618998160-e34014e67546', 800) }),
];
