import { useState } from 'react';
import { isStoreOpen } from '../lib/store-hours';
import { flavorKey, hasValidRodizioFlavors } from '../lib/rodizio';
import { isProductAvailable } from '../lib/product-availability';

import { CartContext } from './cart';

const extrasKey = (item) => item.extras.map(extra => extra.id).sort((a, b) => a - b).join(',');

export function CartProvider({ children }) {
  const [cart, setCart] = useState([]);

  function addItemToCart(item) {
    if (!isStoreOpen() || !isProductAvailable(item) || !hasValidRodizioFlavors(item)) return false;
    const cartId = crypto.randomUUID();
    setCart(previous => {
      const existing = previous.find(line => line.productId === item.productId
        && line.unitCents === item.unitCents
        && line.pricing.promotionVersion === item.pricing.promotionVersion
        && line.comments === item.comments && extrasKey(line) === extrasKey(item) && flavorKey(line) === flavorKey(item)
        && line.quantity + item.quantity <= 99);
      if (!existing) return [...previous, { ...item, cartId }];
      return previous.map(line => line.cartId === existing.cartId ? {
        ...line,
        quantity: line.quantity + item.quantity,
        lineCents: line.lineCents + item.lineCents,
        discountCents: line.discountCents + item.discountCents,
      } : line);
    });
    return true;
  }

  const removeItemFromCart = (cartId) => setCart(previous => previous.filter(item => item.cartId !== cartId));
  const clearCart = () => setCart([]);

  return (
    <CartContext.Provider value={{ cart, addItemToCart, removeItemFromCart, clearCart }}>
      {children}
    </CartContext.Provider>
  );
}
