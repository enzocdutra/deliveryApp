export const STORE_HOURS = {
  openHour: 19,
  closeHour: 24,
  label: '19h às 00h',
};

const storeClock = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo', hour: '2-digit', hourCycle: 'h23',
});

export function isStoreOpen(date = new Date()) {
  const hour = Number(storeClock.format(date));
  return hour >= STORE_HOURS.openHour && hour < STORE_HOURS.closeHour;
}

export function getStoreStatusMessage(date = new Date()) {
  return isStoreOpen(date)
    ? 'Aberto agora'
    : `Fechado no momento. Pedidos das ${STORE_HOURS.label}.`;
}

export function getClosedStoreMessage() {
  return `Estamos fechados no momento. Os pedidos funcionam das ${STORE_HOURS.label}.`;
}
