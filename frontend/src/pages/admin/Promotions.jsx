import { useEffect, useState } from 'react';
import { getCampaignAdmin, getOrderReference, previewCampaign, saveCampaign } from '../../services/Services';
import { money } from '../../lib/pricing';
import { ProductPrice } from '../../components/ProductPrice';

const zone = 'America/Sao_Paulo';
const localTime = new Intl.DateTimeFormat('sv-SE', {
  timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
});
const displayTime = new Intl.DateTimeFormat('pt-BR', { timeZone: zone, dateStyle: 'short', timeStyle: 'short' });
const localInput = value => localTime.format(new Date(value)).replace(' ', 'T');
const statusLabels = { disabled: 'Desativada', scheduled: 'Agendada', active: 'Ativa', ended: 'Encerrada' };
const reasonLabels = {
  eligible: 'Participa', inactive: 'Indisponível', beverage: 'Bebida', excluded_product: 'Produto excluído',
  excluded_category: 'Categoria excluída', review_combo: 'Combo a revisar', mixed_combo: 'Combo com bebida',
  unknown_category: 'Classificação pendente', invalid_price: 'Preço inválido',
};
const field = 'min-h-11 w-full min-w-0 rounded-lg border border-stone-400 bg-white px-3';
const operationError = error => error.response?.data?.error || error.message || 'Não foi possível concluir. Tente novamente.';

function utcFromLocal(value) {
  const guess = Date.parse(`${value}:00Z`);
  if (!Number.isFinite(guess)) throw new Error('Preencha início e fim da campanha.');
  const offset = Date.parse(`${localInput(guess)}:00Z`) - guess;
  const converted = new Date(guess - offset);
  if (localInput(converted) !== value) throw new Error('Confira o horário informado para São Paulo.');
  return converted.toISOString();
}

function formSettings(settings) {
  return { ...settings, startsAt: localInput(settings.startsAt), endsAt: localInput(settings.endsAt), percent: String(settings.discountBps / 100) };
}

function payload(form) {
  const { percent, ...fields } = form;
  return {
    ...fields, discountBps: Math.round(Number(percent) * 100),
    startsAt: utcFromLocal(fields.startsAt), endsAt: utcFromLocal(fields.endsAt),
  };
}

async function readBanner(file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) {
    throw new Error('Escolha JPG, PNG ou WebP de até 2 MB.');
  }
  const image = await createImageBitmap(file);
  const { width, height } = image;
  image.close();
  if (!width || !height || width > 6000 || height > 6000) throw new Error('Use uma imagem de até 6.000 px por lado.');
  const data = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Falha ao ler a imagem.'));
    reader.readAsDataURL(file);
  });
  return { data, width, height };
}

function BannerInput({ label, value, onChange, onError }) {
  return (
    <div className="grid min-w-0 gap-2">
      <label className="grid gap-1 font-semibold">{label}
        <input type="file" accept="image/jpeg,image/png,image/webp" className="w-full text-sm" onChange={async (event) => {
          const [file] = event.target.files;
          event.target.value = '';
          if (!file) return;
          try { onChange(await readBanner(file)); } catch (error) { onError(operationError(error)); }
        }} />
      </label>
      {value && (
        <>
          <img src={value.data} alt={label} width={value.width} height={value.height}
            className="max-h-40 w-full rounded-lg bg-stone-100 object-contain" />
          <button type="button" onClick={() => onChange(null)} className="min-h-11 justify-self-start text-sm text-red-800 underline">Remover {label.toLowerCase()}</button>
        </>
      )}
    </div>
  );
}

function ReferenceLookup() {
  const [reference, setReference] = useState('');
  const [order, setOrder] = useState(null);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <section className="space-y-3 rounded-xl border border-stone-200 bg-white p-4 sm:p-6">
      <h2 className="text-lg font-extrabold">Conferir pedido do WhatsApp</h2>
      <form className="flex flex-wrap items-end gap-2" onSubmit={async event => {
        event.preventDefault();
        setOrder(null);
        setBusy(true);
        setNotice('');
        try { setOrder(await getOrderReference(reference.trim())); }
        catch (error) { setNotice(operationError(error)); }
        finally { setBusy(false); }
      }}>
        <label className="grid min-w-0 flex-1 gap-1 text-sm font-semibold">Referência do pedido
          <input name="reference" value={reference} onChange={event => setReference(event.target.value)}
            maxLength={36} required className={field} autoComplete="off" spellCheck={false} />
        </label>
        <button disabled={busy} className="min-h-11 rounded-lg bg-stone-950 px-4 font-semibold text-white">{busy ? 'Consultando…' : 'Consultar'}</button>
      </form>
      {notice && <p role="alert" className="text-red-800">{notice}</p>}
      {order && <div aria-live="polite" className="space-y-2">
        <p>Preparado em {displayTime.format(new Date(order.preparedAt))}</p>
        <ul className="space-y-1">{order.lines.map((line, index) => <li key={index}>
          <strong>{line.quantity} × {line.name}</strong> · {money(line.lineCents)}
          {line.discountCents > 0 && <span> (Black Friday −{money(line.discountCents)})</span>}
          {line.extras.length > 0 && <p className="text-sm">{line.extras.map(extra => extra.name).join(', ')}</p>}
          {line.flavors.length > 0 && <p className="text-sm">{line.flavors.join(', ')}</p>}
        </li>)}</ul>
        <p className="font-extrabold">Subtotal dos itens {money(order.totalCents)}</p>
      </div>}
    </section>
  );
}

export default function Promotions() {
  const [data, setData] = useState(null);
  const [form, setForm] = useState(null);
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [onlyPending, setOnlyPending] = useState(false);
  const [notice, setNotice] = useState('');
  const [previewError, setPreviewError] = useState('');
  const [busy, setBusy] = useState(false);

  async function load() {
    const result = await getCampaignAdmin();
    setData(result);
    setForm(formSettings(result.settings));
    setProducts(result.products);
  }

  useEffect(() => {
    load().catch(error => setNotice(operationError(error)));
  }, []);

  useEffect(() => {
    if (!form) return;
    const controller = new AbortController();
    const timeout = setTimeout(async () => {
      try {
        const next = await previewCampaign({ ...payload(form), bannerDesktop: null, bannerMobile: null }, controller.signal);
        if (!controller.signal.aborted) { setProducts(next); setPreviewError(''); }
      } catch (error) {
        if (!controller.signal.aborted) setPreviewError(operationError(error));
      }
    }, 250);
    return () => { clearTimeout(timeout); controller.abort(); };
  }, [form]);

  if (!form) return <p role="status">{notice || 'Carregando promoções…'}</p>;

  const set = (key, value) => setForm(previous => ({ ...previous, [key]: value }));
  const toggle = (key, value) => setForm(previous => ({
    ...previous, [key]: previous[key].includes(value) ? previous[key].filter(item => item !== value) : [...previous[key], value],
  }));
  const categories = [...new Set(['Bebidas', ...data.products.map(product => product.categoria), ...form.excludedCategories])].sort();
  const eligible = products.filter(product => product.reason === 'eligible').length;
  const pending = product => ['review_combo', 'unknown_category', 'invalid_price'].includes(product.reason);
  const filtered = products.filter(product => (!onlyPending || pending(product))
    && `${product.nome} ${product.categoria} ${product.id}`.toLocaleLowerCase('pt-BR').includes(search.trim().toLocaleLowerCase('pt-BR')));
  const currentIds = new Set(data.products.map(product => product.id));
  const removedIds = [...new Set([...form.excludedProductIds, ...form.reviewedComboIds])].filter(id => !currentIds.has(id));

  async function submit(event) {
    event.preventDefault();
    setNotice('');
    try {
      const next = payload(form);
      if (next.enabled && !window.confirm('Salvar a campanha habilitada para o período e as exclusões selecionados?')) return;
      if (!next.enabled && data.settings.enabled && !window.confirm('Desativar a campanha Black Friday?')) return;
      setBusy(true);
      await saveCampaign(next);
      await load();
      setNotice('Configuração salva.');
    } catch (error) {
      setNotice(operationError(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5 text-stone-950">
      <header>
        <h1 className="text-2xl font-black">Marketing / Promoções</h1>
        <p className="mt-1 text-sm">Status publicado <strong>{statusLabels[data.status]}</strong></p>
      </header>
      <form onSubmit={submit}>
        <fieldset disabled={busy} className="min-w-0 space-y-5 rounded-xl border border-stone-200 bg-white p-4 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1 text-sm font-semibold">Nome da campanha
              <input required maxLength={80} value={form.name} className={field} onChange={event => set('name', event.target.value)} />
            </label>
            <label className="grid gap-1 text-sm font-semibold">Desconto (%)
              <input required type="number" min="0.01" max="100" step="0.01" value={form.percent} className={field} onChange={event => set('percent', event.target.value)} />
            </label>
            <label className="grid gap-1 text-sm font-semibold">Início (São Paulo)
              <input required type="datetime-local" value={form.startsAt} className={field} onChange={event => set('startsAt', event.target.value)} />
            </label>
            <label className="grid gap-1 text-sm font-semibold">Término exclusivo (São Paulo)
              <input required type="datetime-local" value={form.endsAt} className={field} onChange={event => set('endsAt', event.target.value)} />
            </label>
          </div>
          <label className="flex min-h-11 items-center gap-2 font-semibold">
            <input type="checkbox" checked={form.enabled} onChange={event => set('enabled', event.target.checked)} /> Habilitar campanha no período
          </label>
          <fieldset className="grid gap-2 rounded-lg border border-stone-200 p-3 sm:grid-cols-3">
            <legend className="px-2 font-bold">Categorias excluídas</legend>
            {categories.map(category => <label key={category} className="flex min-h-8 items-center gap-2 text-sm">
              <input type="checkbox" checked={form.excludedCategories.includes(category)}
                disabled={category === 'Bebidas'} onChange={() => toggle('excludedCategories', category)} /> {category || 'Sem categoria'}
            </label>)}
          </fieldset>
          <section className="space-y-3" aria-labelledby="promotion-preview">
            <h2 id="promotion-preview" className="font-extrabold">Prévia de produtos</h2>
            <p>Só marque um combo após conferir a composição inteira, inclusive acompanhamentos.</p>
            <p role="status" className="text-sm font-semibold">{eligible} participantes · {products.length - eligible} fora · {products.filter(pending).length} para revisar</p>
            {previewError && <p role="alert" className="text-sm text-red-800">{previewError}</p>}
            <label className="grid gap-1 text-sm font-semibold">Buscar por nome, categoria ou ID
              <input type="search" className={field} value={search} onChange={event => setSearch(event.target.value)} />
            </label>
            <label className="flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" checked={onlyPending}
              onChange={event => setOnlyPending(event.target.checked)} /> Apenas itens para revisar</label>
            <ul className="max-h-96 divide-y divide-stone-200 overflow-y-auto overscroll-contain rounded-lg border border-stone-200">
              {filtered.map(product => (
                <li key={product.id} className="flex flex-wrap justify-between gap-2 p-3">
                  <div className="min-w-0">
                    <p className="break-words font-bold">{product.nome}</p>
                    <p className="text-sm text-stone-700">{product.categoria} · {product.id} · {reasonLabels[product.reason]}</p>
                    {product.categoria === 'Combos' && product.descricao && <p className="max-w-xl text-sm text-stone-700">{product.descricao}</p>}
                    <ProductPrice pricing={product.pricing} showBadge className="mt-1" />
                  </div>
                  <div className="grid gap-1 text-sm">
                    <label className="flex items-center gap-2"><input type="checkbox"
                      checked={form.excludedProductIds.includes(product.id)} onChange={() => toggle('excludedProductIds', product.id)} /> Excluir produto</label>
                    {product.canReviewCombo && <label className="flex items-center gap-2"><input type="checkbox"
                      checked={form.reviewedComboIds.includes(product.id)} onChange={() => toggle('reviewedComboIds', product.id)} /> Composição revisada e sem bebida</label>}
                  </div>
                </li>
              ))}
              {!filtered.length && <li className="p-3 text-sm">Nenhum produto encontrado.</li>}
            </ul>
            {removedIds.map(id => <div key={id} className="flex flex-wrap items-center gap-2 text-sm">
              <span>Produto {id} removido ou substituído</span>
              <button type="button" className="min-h-11 text-red-800 underline" onClick={() => {
                setForm(previous => ({ ...previous, excludedProductIds: previous.excludedProductIds.filter(value => value !== id),
                  reviewedComboIds: previous.reviewedComboIds.filter(value => value !== id) }));
              }}>Retirar da seleção</button>
            </div>)}
          </section>
          <section className="space-y-3" aria-labelledby="banner-heading">
            <h2 id="banner-heading" className="font-extrabold">Arte da campanha</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <BannerInput label="Imagem desktop" value={form.bannerDesktop} onChange={value => set('bannerDesktop', value)} onError={setNotice} />
              <BannerInput label="Imagem mobile" value={form.bannerMobile} onChange={value => set('bannerMobile', value)} onError={setNotice} />
            </div>
            <label className="grid gap-1 text-sm font-semibold">Texto alternativo da arte
              <input maxLength={300} value={form.bannerAlt} className={field} onChange={event => set('bannerAlt', event.target.value)} />
            </label>
            <label className="grid gap-1 text-sm font-semibold">Apresentação da arte
              <select value={form.bannerCtaMode} className={field} onChange={event => set('bannerCtaMode', event.target.value)}>
                <option value="label">Arte com botão Ver ofertas</option>
                <option value="image">Apenas a imagem clicável</option>
              </select>
            </label>
            <p className="text-sm text-stone-700">O link abre a seção de ofertas do cardápio.</p>
          </section>
          <p role="status" className="text-sm font-semibold">{notice}</p>
          <button type="submit" className="min-h-11 rounded-lg bg-red-800 px-5 font-bold text-white hover:bg-red-900">
            {busy ? 'Salvando…' : 'Salvar campanha'}
          </button>
        </fieldset>
      </form>
      <ReferenceLookup />
      <section className="rounded-xl border border-stone-200 bg-white p-4 sm:p-6">
        <h2 className="mb-3 text-lg font-extrabold">Histórico de alterações</h2>
        {data.log.length ? <ul className="space-y-2 text-sm">{data.log.map(change => <li key={change.version}>
          {displayTime.format(new Date(change.changed_at))} · Operador {change.operator_id} · Versão {change.version}
          {' · '}{change.settings.enabled ? 'Habilitada' : 'Desativada'} · {change.settings.discountBps / 100}%
        </li>)}</ul> : <p className="text-sm">Nenhuma alteração registrada.</p>}
      </section>
    </div>
  );
}

