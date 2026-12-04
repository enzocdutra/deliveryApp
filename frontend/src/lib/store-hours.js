const regularHours = {
  openHour: 19,
  closeHour: 24,
  label: '19h às 00h',
};

const hourMs = 60 * 60 * 1000;
const weekendOpenings = ['2026-12-04', '2026-12-05', '2026-12-06']
  .map(day => Date.parse(`${day}T15:00:00-03:00`));
const weekendShiftMs = 10 * hourMs;
const weekendStartsAt = weekendOpenings[0] - 15 * hourMs;
const weekendEndsAt = weekendOpenings.at(-1) + weekendShiftMs;

const storeClock = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo', hour: '2-digit', hourCycle: 'h23',
});

export function isStoreOpen(date = new Date()) {
  const timestamp = date.valueOf();
  if (weekendOpenings.some(opening => timestamp >= opening && timestamp < opening + weekendShiftMs)) return true;

  const hour = Number(storeClock.format(date));
  return hour >= regularHours.openHour && hour < regularHours.closeHour;
}

export function getStoreHoursLabel(date = new Date()) {
  const timestamp = date.valueOf();
  return timestamp >= weekendStartsAt && timestamp < weekendEndsAt
    ? '15h à 1h da madrugada seguinte (4 a 6/12)'
    : regularHours.label;
}

export function getStoreStatusMessage(date = new Date()) {
  return isStoreOpen(date)
    ? 'Aberto agora'
    : `Fechado no momento. Pedidos das ${getStoreHoursLabel(date)}.`;
}

export function getClosedStoreMessage() {
  return `Estamos fechados no momento. Os pedidos funcionam das ${getStoreHoursLabel()}.`;
}
