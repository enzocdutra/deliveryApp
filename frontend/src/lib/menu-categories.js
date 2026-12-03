export const menuCategories = [
  ['Combos', 'Combos', '🍱'],
  ['Normais', 'Hambúrgueres', '🍛'],
  ['Camarao', 'Camarão', '🦐'],
  ['Duplos', 'Duplos', '🥘'],
  ['Agridoce', 'Agridoces', '🍖'],
  ['AgridoceGeleia', 'Agridoces com geleia', '🍯'],
  ['Alaminuta', 'À la minuta', '🍱'],
  ['Doces', 'Doces', '🍮'],
  ['Petiscos', 'Petiscos', '🍟'],
  ['Bebidas', 'Bebidas', '🥤'],
].map(([key, title, icon], index) => ({ key, title, icon, anchor: `categoria-${index + 1}` }));
