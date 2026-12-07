const regularHours = {
  openHour: 19,
  closeHour: 24,
  label: '19h às 00h',
};

const storeClock = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo', hour: '2-digit', hourCycle: 'h23',
});

export function isStoreOpen(date = new Date()) {
  const hour = Number(storeClock.format(date));
  return hour >= regularHours.openHour && hour < regularHours.closeHour;
}

export function getStoreHoursLabel() {
  return regularHours.label;
}

export function getStoreStatusMessage(date = new Date()) {
  return isStoreOpen(date)
    ? 'Aberto agora'
    : `Fechado no momento. Pedidos das ${getStoreHoursLabel()}.`;
}

export function getClosedStoreMessage() {
  return `Estamos fechados no momento. Os pedidos funcionam das ${getStoreHoursLabel()}.`;
}
