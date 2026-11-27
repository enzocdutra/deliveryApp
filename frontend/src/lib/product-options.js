// Catálogo local de reserva. O servidor valida os adicionais novamente na cotação.
export const extraOptions = {
  Proteinas: [
    { id: 1, name: 'Adicional de bife bovino', price: 14 },
    { id: 2, name: 'Adicional de bife de frango', price: 12 },
    { id: 3, name: 'Bacon', price: 8 },
    { id: 4, name: 'Lombo canadense', price: 4 },
  ],
  Queijos: [
    { id: 5, name: 'Adicional de mussarela', price: 5 },
    { id: 6, name: 'Cheddar fatia', price: 5 },
    { id: 7, name: 'Adicional provolone', price: 5 },
    { id: 8, name: 'Cheddar cremoso', price: 5 },
    { id: 9, name: 'Adicional catupiry', price: 5 },
  ],
  Molhos: [
    { id: 10, name: 'Barbecue', price: 4 },
    { id: 11, name: 'Geleia de pimenta', price: 6 },
    { id: 12, name: 'Geleia de abacaxi com pimenta', price: 6 },
    { id: 13, name: 'Geleia de morango com pimenta', price: 6 },
    { id: 14, name: 'Geleia de uva com vinho', price: 6 },
    { id: 15, name: 'Geleia de maracuja com pimenta', price: 6 },
    { id: 30, name: 'Pote de maionese', price: 3 },
  ],
  Vegetais: [
    { id: 16, name: 'Pickles', price: 3 },
    { id: 17, name: 'Cebola roxa crua', price: 5 },
    { id: 18, name: 'Cebola roxa caramelizada', price: 5 },
    { id: 19, name: 'Tomate', price: 4 },
    { id: 20, name: 'Alface', price: 3 },
    { id: 21, name: 'Pimentões', price: 4 },
    { id: 22, name: 'Rucula', price: 3 },
  ],
  'Extras especiais': [
    { id: 23, name: 'Aneis de cebola', price: 5 },
    { id: 24, name: 'Doritos', price: 5 },
    { id: 25, name: 'Abacaxi caramelizado', price: 5 },
    { id: 26, name: 'Figo caramelizado', price: 5 },
    { id: 27, name: 'Pessego', price: 4 },
    { id: 28, name: 'Nutella', price: 5 },
    { id: 29, name: 'Doce de leite', price: 3 },
  ],
};

export const hamburgerCategories = ['Normais', 'Duplos', 'Camarao', 'Agridoce', 'AgridoceGeleia'];
export const maxHamburgerExtras = 3;
export const mayonnaiseExtraId = 30;
