import jwt from 'jsonwebtoken';

export function requireOperator(req, res, next) {
  const [scheme, token] = (req.get('authorization') || '').split(' ');
  const secret = process.env.JWT_SECRET;
  if (scheme !== 'Bearer' || !token || !secret || secret === 'fallback_secret') {
    return res.status(401).json({ error: 'Autenticação de operador necessária.' });
  }

  let user;
  try {
    user = jwt.verify(token, secret, { algorithms: ['HS256'] });
  } catch {
    return res.status(401).json({ error: 'Sessão inválida ou expirada.' });
  }

  const operators = (process.env.STORE_OPERATOR_IDS || '').split(',').map(id => id.trim());
  if (!Number.isSafeInteger(user.id) || user.id <= 0 || !operators.includes(String(user.id))) {
    return res.status(403).json({ error: 'Esta conta não tem permissão de operador.' });
  }
  req.user = user;
  next();
}

