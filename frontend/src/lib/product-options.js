// Catálogo local de reserva. O servidor valida os adicionais novamente na cotação.
export const extraOptions = {
  Proteinas: [
    { id: 1, name: 'Adicional de bife bovino', price: 15 },
    { id: 2, name: 'Adicional de bife de frango', price: 13 },
    { id: 3, name: 'Bacon', price: 9 },
    { id: 4, name: 'Lombo canadense', price: 4 },
  ],
  Queijos: [
    { id: 5, name: 'Adicional de mussarela', price: 6 },
    { id: 6, name: 'Cheddar fatia', price: 6 },
    { id: 7, name: 'Adicional provolone', price: 6 },
    { id: 8, name: 'Cheddar cremoso', price: 6 },
    { id: 9, name: 'Adicional catupiry', price: 6 },
  ],
  Molhos: [
    { id: 10, name: 'Barbecue', price: 6 },
    { id: 11, name: 'Geleia de pimenta', price: 7 },
    { id: 12, name: 'Geleia de abacaxi com pimenta', price: 7 },
    { id: 13, name: 'Geleia de morango com pimenta', price: 7 },
    { id: 14, name: 'Geleia de uva com vinho', price: 7 },
    { id: 15, name: 'Geleia de maracuja com pimenta', price: 7 },
    { id: 30, name: 'Pote de maionese', price: 4 },
  ],
  Vegetais: [
    { id: 16, name: 'Pickles', price: 4 },
    { id: 17, name: 'Cebola roxa crua', price: 5 },
    { id: 18, name: 'Cebola roxa caramelizada', price: 6 },
    { id: 19, name: 'Tomate', price: 5 },
    { id: 20, name: 'Alface', price: 4 },
    { id: 21, name: 'Pimentões', price: 6 },
    { id: 22, name: 'Rucula', price: 4 },
  ],
  'Extras especiais': [
    { id: 23, name: 'Aneis de cebola', price: 7 },
    { id: 24, name: 'Doritos', price: 5 },
    { id: 25, name: 'Abacaxi caramelizado', price: 7 },
    { id: 26, name: 'Figo caramelizado', price: 7 },
    { id: 27, name: 'Pessego', price: 7 },
    { id: 28, name: 'Nutella', price: 5 },
    { id: 29, name: 'Doce de leite', price: 3 },
  ],
};

export const hamburgerCategories = ['Normais', 'Duplos', 'Camarao', 'Agridoce', 'AgridoceGeleia'];
export const maxHamburgerExtras = 3;
export const mayonnaiseExtraId = 30;
