import * as Product from "../models/productModel.js";
import { isDataUrl } from "../utils/imageBase64.js";
import { getCampaign } from "../models/promotionModel.js";
import { resolvePrice, toCents } from "../services/promotionPricing.js";

function withPublicPrice(product, campaign) {
  try {
    return { ...product, pricing: resolvePrice(product, campaign, campaign.now) };
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    return { ...product, pricing: null };
  }
}

function validPrice(value) {
  try {
    toCents(value);
    return true;
  } catch {
    return false;
  }
}

// Listar todos
export const listProducts = async (req, res) => {
  try {
    const products = await Product.getAll({ imageUrls: req.query.visual === 'urls' });
    const campaign = await getCampaign();
    res.set('Cache-Control', 'no-store').json(products.map(({ image_version, ...product }) => withPublicPrice({
      ...product,
      imagem: image_version ? `/produtos/${product.id}/imagem?v=${image_version}` : product.imagem,
    }, campaign)));
  } catch (err) {
    console.error("Erro ao listar produtos:", err);
    res.status(500).json({ error: "Erro ao listar produtos." });
  }
};

export const getProductImage = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) return res.sendStatus(404);
  try {
    const product = await Product.getImage(id);
    const match = /^data:(image\/(?:jpeg|jpg|png|gif|webp|avif|bmp|svg\+xml));base64,([a-z\d+/=\s]+)$/i.exec(product?.imagem || '');
    if (!match) return res.sendStatus(404);
    const [, mime, encoded] = match;
    res.set({
      'Cache-Control': req.query.v === product.version ? 'public, max-age=86400, immutable' : 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
    });
    return res.type(mime).send(Buffer.from(encoded, 'base64'));
  } catch (error) {
    console.error('Erro ao buscar imagem do produto:', error.code || error.name);
    return res.sendStatus(500);
  }
};

// Buscar por ID
export const getProduct = async (req, res) => {
  const { id } = req.params;
  
  try {
    const product = await Product.getById(id);
    if (!product) {
      return res.status(404).json({ error: "Produto não encontrado." });
    }
    const campaign = await getCampaign();
    res.set('Cache-Control', 'no-store').json(withPublicPrice(product, campaign));
  } catch (err) {
    console.error("Erro ao buscar produto:", err);
    res.status(500).json({ error: "Erro ao buscar produto." });
  }
};

// Criar
export const createProduct = async (req, res) => {
  const { nome, descricao, preco, categoria, imagem } = req.body;

  if (!nome || !descricao || preco === undefined || !categoria) {
    return res.status(400).json({ error: "Campos obrigatórios: nome, descricao, preco, categoria." });
  }

  if (!validPrice(preco)) {
    return res.status(400).json({ error: "Preço inválido." });
  }

  if (imagem && !isDataUrl(imagem)) {
    return res.status(400).json({ error: "Imagem deve estar em Data URL (base64)." });
  }

  try {
    const novoProduto = await Product.create({ nome, descricao, preco: String(preco).replace(',', '.'), categoria, imagem });
    res.status(201).json(novoProduto);
  } catch (err) {
    console.error("Erro ao criar produto:", err);
    res.status(500).json({ 
      error: "Erro ao criar produto", 
      details: err.message 
    });
  }
};

// Atualizar
export const updateProduct = async (req, res) => {
  const { id } = req.params;
  const { nome, descricao, preco, categoria, imagem } = req.body;

  if (!nome || !descricao || preco === undefined || !categoria) {
    return res.status(400).json({ error: "Campos obrigatórios: nome, descricao, preco, categoria." });
  }

  if (!validPrice(preco)) {
    return res.status(400).json({ error: "Preço inválido." });
  }

  if (imagem && !isDataUrl(imagem)) {
    return res.status(400).json({ error: "Imagem deve estar em Data URL (base64)." });
  }

  try {
    const result = await Product.update({ id, nome, descricao, preco: String(preco).replace(',', '.'), categoria, imagem });
    
    if (result.changes === 0) {
      return res.status(404).json({ error: "Produto não encontrado." });
    }

    // Retorna o produto atualizado
    if (result.product) {
      res.json(result.product);
    } else {
      // Se não retornou o produto, busca novamente
      const updatedProduct = await Product.getById(id);
      res.json(updatedProduct);
    }
  } catch (err) {
    console.error("Erro ao atualizar produto:", err);
    res.status(500).json({ error: "Erro ao atualizar produto." });
  }
};

// Alterar disponibilidade no cardápio
export const updateProductStatus = async (req, res) => {
  const { ativo } = req.body;

  if (typeof ativo !== "boolean") {
    return res.status(400).json({ error: "O campo ativo deve ser verdadeiro ou falso." });
  }

  try {
    const product = await Product.setActive(req.params.id, ativo);
    if (!product) {
      return res.status(404).json({ error: "Produto não encontrado." });
    }
    res.json(product);
  } catch (err) {
    console.error("Erro ao alterar disponibilidade do produto:", err);
    res.status(500).json({ error: "Erro ao alterar disponibilidade do produto." });
  }
};

// Deletar
export const deleteProduct = async (req, res) => {
  const { id } = req.params;
  
  try {
    const result = await Product.remove(id);
    if (result.changes === 0) {
      return res.status(404).json({ error: "Produto não encontrado." });
    }
    res.status(200).json({ message: "Produto excluído com sucesso" });
  } catch (err) {
    console.error("Erro ao excluir produto:", err);
    res.status(500).json({ error: "Erro ao excluir produto." });
  }
};

// Listar por categoria
export const listProductsByCategory = async (req, res) => {
  const { categoria } = req.params;
  
  try {
    const products = await Product.getByCategory(categoria);
    const campaign = await getCampaign();
    res.set('Cache-Control', 'no-store').json(products.map(product => withPublicPrice(product, campaign)));
  } catch (err) {
    console.error("Erro ao listar produtos por categoria:", err);
    res.status(500).json({ error: "Erro ao listar produtos por categoria." });
  }
};
