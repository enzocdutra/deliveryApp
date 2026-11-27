export const menuCategories = [
  ['Combos', 'Combos'],
  ['Normais', 'Hambúrgueres'],
  ['Camarao', 'Camarão'],
  ['Duplos', 'Duplos'],
  ['Agridoce', 'Agridoces'],
  ['AgridoceGeleia', 'Agridoces com geleia'],
  ['Alaminuta', 'À la minuta'],
  ['Doces', 'Doces'],
  ['Petiscos', 'Petiscos'],
  ['Bebidas', 'Bebidas'],
].map(([key, title], index) => ({ key, title, anchor: `categoria-${index + 1}` }));
