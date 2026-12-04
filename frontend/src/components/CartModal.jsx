import { useContext, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { CartContext } from '../Context/cart';
import { flavorNames, hasValidRodizioFlavors } from '../lib/rodizio';
import { isProductAvailable, PRODUCT_UNAVAILABLE_MESSAGE } from '../lib/product-availability';
import { centsFromPrice, money } from '../lib/pricing';
import { prepareOrder, quoteOrder } from '../services/Services';
import { useStoreDialog } from '../hooks/useStoreDialog';

const whatsappUrl = (message) => `https://wa.me/555397082320?text=${encodeURIComponent(message)}`;
const dateFormat = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo' });
const field = 'w-full min-w-0 rounded-lg border border-stone-400 bg-white px-3 py-2.5 text-base';

function orderMessage(order, cart, form) {
  const items = order.lines.map((line, index) => {
    const parts = [
      `🍔 *${line.name}*`,
      `📦 Quantidade: *${line.quantity}*`,
      `💰 Valor: *${money(line.lineCents)}*`,
    ];
    if (line.discountCents) parts.push(`Desconto Black Friday: ${money(line.discountCents)}`);
    if (line.flavors.length) parts.push(`*Sabores: ${flavorNames(line.flavors).join(', ')}*`);
    if (line.extras.length) {
      parts.push('*➕ Adicionais:*', ...line.extras.map(extra => `*• ${extra.name} (+${money(centsFromPrice(extra.price))})*`));
    }
    if (cart[index].comments) parts.push(`📝 *Observações: ${cart[index].comments}*`);
    parts.push('────────────────────');
    return parts.join('\n');
  });
  const address = [form.address, form.neighborhood].filter(Boolean).join(', ');
  const delivery = form.delivery === 'entrega'
    ? `📍 Entrega: ${address}${form.complement ? ` - ${form.complement}` : ''}\nFrete a combinar com a loja.`
    : '🏠 Retirada no local - Av. Presidente Vargas 24';
  const payment = {
    pix: '💳 Pagamento: PIX',
    cartoes: `💳 Pagamento: Cartão ${form.cardType} (${form.cardBrand})`,
    dinheiro: `💵 Pagamento: Dinheiro - Troco para R$ ${form.changeFor}`,
  };
  return [
    `📢 *NOVO PEDIDO - ${dateFormat.format(new Date(order.preparedAt))}* 📢`,
    `🍽️ Pedido:\n${items.join('\n\n')}`,
    `*🧾 Total: ${money(order.totalCents)}*`,
    `🙍‍♂️ Cliente: ${form.clientName}`,
    delivery,
    payment[form.payment],
    `Referência: ${order.reference}`,
    '_Pedido via cardapiolaburguer.netlify.app_',
  ].join('\n\n');
}

function matchesCart(quote, cart) {
  return quote.lines.every((line, index) => {
    const item = cart[index];
    return line.unitCents === item.unitCents
      && line.name === item.name
      && line.discountCents === item.discountCents;
  });
}

const requestLines = cart => cart.map(item => ({
  productId: item.productId, quantity: item.quantity,
  extraIds: item.extras.map(extra => extra.id), flavors: item.flavors,
}));

const priceReviewMessage = 'O valor ou desconto mudou. Confira o subtotal atualizado antes de confirmar.';
const initialForm = { clientName: '', delivery: 'retirar', address: '', neighborhood: '', complement: '', payment: 'pix', cardType: 'Débito', cardBrand: '', changeFor: '' };

export default function CartModal({ isOpen, onClose, storeOpen, hoursLabel, campaignVersion }) {
  const { cart, removeItemFromCart, clearCart } = useContext(CartContext);
  const [form, setForm] = useState(initialForm);
  const [review, setReview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [message, setMessage] = useState('');
  const [completed, setCompleted] = useState(null);
  const attempt = useRef(null);
  const dialog = useStoreDialog(isOpen);
  const validFlavors = cart.every(hasValidRodizioFlavors);
  const available = cart.every(item => isProductAvailable(item));
  const activeReview = review?.cart === cart ? review.quote : null;
  const totals = completed || activeReview || cart.reduce((sum, item) => ({
    totalCents: sum.totalCents + item.lineCents,
    discountCents: sum.discountCents + item.discountCents,
  }), { totalCents: 0, discountCents: 0 });

  useEffect(() => {
    if (!isOpen || !cart.length || completed || busy || !available || !validFlavors || attempt.current) return;
    const controller = new AbortController();
    quoteOrder(requestLines(cart), controller.signal).then(quote => {
      if (controller.signal.aborted) return;
      if (!matchesCart(quote, cart)) {
        setReview({ cart, quote });
        setNotice(priceReviewMessage);
      } else {
        setReview(previous => previous?.cart === cart && !matchesCart(previous.quote, cart)
          ? { cart, quote } : previous);
      }
    }).catch(() => {});
    return () => controller.abort();
  }, [isOpen, cart, campaignVersion, completed, busy, available, validFlavors]);

  function close() {
    if (busy) return;
    if (completed) {
      clearCart();
      setForm(initialForm);
      setCompleted(null);
      setMessage('');
    }
    setReview(null);
    attempt.current = null;
    setNotice('');
    onClose();
  }

  const change = (event) => setForm(previous => ({ ...previous, [event.target.name]: event.target.value }));

  async function checkout(event) {
    event.preventDefault();
    if (busy || !cart.length || !storeOpen || !available || !validFlavors || completed) return;
    const { clientName, delivery, address, payment, cardBrand, changeFor } = form;
    if (!clientName.trim() || (delivery === 'entrega' && !address.trim())
      || (payment === 'cartoes' && !cardBrand.trim()) || (payment === 'dinheiro' && !changeFor.trim())) {
      setNotice('Preencha os dados obrigatórios para continuar.');
      return;
    }
    setBusy(true);
    setNotice('');
    try {
      const lines = requestLines(cart);
      const quote = activeReview || await quoteOrder(lines);
      if (!activeReview && !matchesCart(quote, cart)) {
        setReview({ cart, quote });
        setNotice(priceReviewMessage);
        return;
      }
      if (attempt.current?.quoteToken !== quote.quoteToken) {
        attempt.current = { requestId: crypto.randomUUID(), quoteToken: quote.quoteToken };
      }
      // Retém a mesma cotação se a resposta de preparação se perder.
      setReview({ cart, quote, accepted: true });
      const order = await prepareOrder({ ...attempt.current, expiresAtMs: quote.expiresAtMs, lines });
      const orderText = orderMessage(order, cart, form);
      setCompleted(order);
      setMessage(orderText);
      window.open(whatsappUrl(orderText), '_blank', 'noopener,noreferrer');
    } catch (error) {
      const response = error.response?.data;
      if (response?.quote) {
        attempt.current = null;
        setReview({ cart, quote: response.quote });
      } else if (error.response?.status === 409) {
        attempt.current = null;
        setReview(null);
      }
      setNotice(response?.error || 'Não foi possível validar o pedido. Tente novamente.');
    } finally {
      setBusy(false);
    }
  }

  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(message);
      setNotice('Mensagem copiada. Cole no WhatsApp da loja.');
    } catch {
      setNotice('Abra o WhatsApp pelo link ou selecione a mensagem abaixo para copiar.');
    }
  }

  if (!isOpen) return null;
  const needsReview = activeReview && !review.accepted;
  return (
    <dialog ref={dialog} onCancel={(event) => { event.preventDefault(); close(); }}
      aria-labelledby="cart-title" className="store-dialog store-cart m-auto w-[calc(100%-1.5rem)] max-w-xl rounded-xl bg-white text-stone-950">
      <form onSubmit={checkout} className="flex max-h-[min(90dvh,52rem)] flex-col">
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-stone-200 px-4 py-3 sm:px-6">
          <h2 id="cart-title" className="text-xl font-extrabold">Seu carrinho</h2>
          <button type="button" onClick={close} aria-label="Fechar carrinho" disabled={busy}
            className="grid size-11 place-items-center rounded-lg hover:bg-stone-100"><X aria-hidden="true" /></button>
        </header>

        <div className="min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6">
          {completed ? (
            <section className="space-y-4">
              <h3 className="text-lg font-bold">Pedido preparado</h3>
              <p>Envie a mensagem no WhatsApp para combinar a entrega ou retirada e o pagamento.</p>
              <p className="break-all text-sm text-stone-700">Referência {completed.reference}</p>
              <div className="flex flex-wrap gap-3">
                <a href={whatsappUrl(message)} target="_blank" rel="noopener noreferrer"
                  className="rounded-lg bg-emerald-800 px-4 py-3 font-bold text-white hover:bg-emerald-900">Abrir WhatsApp</a>
                <button type="button" onClick={copyMessage} className="rounded-lg border border-stone-400 px-4 py-3">Copiar mensagem</button>
              </div>
              <details><summary className="cursor-pointer">Ver mensagem</summary><p className="mt-2 whitespace-pre-wrap break-words text-sm">{message}</p></details>
            </section>
          ) : cart.length ? (
            <>
              <ul className="divide-y divide-stone-200">
                {cart.map((item, index) => {
                  const line = activeReview?.lines[index] || item;
                  return (
                    <li key={item.cartId} className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0">
                      <div className="min-w-0">
                        <h3 className="break-words font-bold">{line.name}</h3>
                        <p className="text-sm text-stone-700">{line.quantity} × {money(line.unitCents)}</p>
                        {line.discountCents > 0 && <p className="text-sm text-red-800">Black Friday −{money(line.discountCents)}</p>}
                        {item.flavors.length > 0 && <p className="text-sm">{flavorNames(item.flavors).join(', ')}</p>}
                        {line.extras.length > 0 && <p className="text-sm">{line.extras.map(extra => extra.name).join(', ')}</p>}
                        {item.comments && <p className="break-words text-sm text-stone-700">{item.comments}</p>}
                      </div>
                      <div className="text-right">
                        <p className="font-bold tabular-nums">{money(line.lineCents)}</p>
                        <button type="button" onClick={() => { removeItemFromCart(item.cartId); setNotice(''); }}
                          aria-label={`Remover ${line.name}`} disabled={busy} className="min-h-11 text-sm text-red-800 underline">Remover</button>
                      </div>
                    </li>
                  );
                })}
              </ul>
              <fieldset disabled={busy} className="mt-4 grid min-w-0 gap-4 border-t border-stone-200 pt-4">
                <legend className="pr-2 font-extrabold">Dados do pedido</legend>
                <label className="grid gap-1 text-sm font-semibold">Seu nome
                  <input name="clientName" value={form.clientName} onChange={change} required maxLength={100} autoComplete="name" className={field} />
                </label>
                <label className="grid gap-1 text-sm font-semibold">Tipo de entrega
                  <select name="delivery" value={form.delivery} onChange={change} className={field}>
                    <option value="retirar">Retirar na loja</option><option value="entrega">Entrega</option>
                  </select>
                </label>
                {form.delivery === 'entrega' && (
                  <>
                    <label className="grid gap-1 text-sm font-semibold">Endereço e número
                      <input name="address" value={form.address} onChange={change} required maxLength={180} autoComplete="street-address" className={field} />
                    </label>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="grid gap-1 text-sm font-semibold">Bairro
                        <input name="neighborhood" value={form.neighborhood} onChange={change} maxLength={80} className={field} />
                      </label>
                      <label className="grid gap-1 text-sm font-semibold">Complemento
                        <input name="complement" value={form.complement} onChange={change} maxLength={100} className={field} />
                      </label>
                    </div>
                  </>
                )}
                <label className="grid gap-1 text-sm font-semibold">Forma de pagamento
                  <select name="payment" value={form.payment} onChange={change} className={field}>
                    <option value="pix">PIX</option><option value="cartoes">Cartão</option><option value="dinheiro">Dinheiro</option>
                  </select>
                </label>
                {form.payment === 'cartoes' && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="grid gap-1 text-sm font-semibold">Tipo de cartão
                      <select name="cardType" value={form.cardType} onChange={change} className={field}><option>Débito</option><option>Crédito</option></select>
                    </label>
                    <label className="grid gap-1 text-sm font-semibold">Bandeira
                      <input name="cardBrand" value={form.cardBrand} onChange={change} required maxLength={40} className={field} />
                    </label>
                  </div>
                )}
                {form.payment === 'dinheiro' && (
                  <label className="grid gap-1 text-sm font-semibold">Troco para
                    <input name="changeFor" inputMode="decimal" value={form.changeFor} onChange={change} required maxLength={14} className={field} />
                  </label>
                )}
              </fieldset>
            </>
          ) : <p>Seu carrinho está vazio.</p>}
        </div>

        <footer className="shrink-0 space-y-2 border-t border-stone-200 bg-stone-50 p-4 sm:px-6">
          <p role="status" className="text-sm font-semibold text-red-800">{notice}</p>
          {cart.length > 0 && (
            <>
              {!available && !completed && <p role="alert" className="text-sm text-red-800">{PRODUCT_UNAVAILABLE_MESSAGE}</p>}
              {!validFlavors && <p role="alert" className="text-sm text-red-800">Selecione 6 sabores para cada caixa de rodízio.</p>}
              {totals.discountCents > 0 && (
                <p className="flex justify-between gap-2 text-sm text-red-800"><span>Desconto Black Friday</span><span>−{money(totals.discountCents)}</span></p>
              )}
              <p className="flex flex-wrap justify-between gap-2 text-lg font-extrabold tabular-nums"><span>Subtotal dos itens</span><span>{money(totals.totalCents)}</span></p>
              {form.delivery === 'entrega' && <p className="text-sm text-stone-700">Frete a combinar com a loja.</p>}
              {completed ? (
                <button type="button" onClick={close} className="w-full rounded-lg border border-stone-400 py-3 font-bold">Voltar ao cardápio</button>
              ) : (
                <button type="submit" disabled={busy || !storeOpen || !validFlavors || !available}
                  className="store-action min-h-12 w-full rounded-lg bg-red-700 px-3 py-2 font-bold text-white hover:bg-red-800 disabled:opacity-60">
                  {!storeOpen ? `Pedidos das ${hoursLabel}` : busy ? 'Validando pedido…' : needsReview ? 'Confirmar preço e abrir WhatsApp' : 'Enviar via WhatsApp'}
                </button>
              )}
            </>
          )}
        </footer>
      </form>
    </dialog>
  );
}
