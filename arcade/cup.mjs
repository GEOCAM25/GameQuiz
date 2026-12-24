// One set of challenges for everybody in Chile. The timer only starts when a round is visible.
export function cupDay(now = Date.now()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Santiago', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(now)
  const number = k => parts.find(p => p.type === k).value
  return number('year') + number('month') + number('day')
}

export function cupSettings(day) {
  const categories = ['chile','animales','espacio','gastronomia','cuerpo','histchile','prehistoria']
  const date = Date.UTC(+day.slice(0,4),+day.slice(4,6)-1,+day.slice(6))
  return {mode:'party',category:categories[Math.floor(date/86400000)%categories.length],count:6,
          time:15,difficulty:'normal',study:true,day}
}

export function finishCup(record, day, score, correct) {
  const previous = record?.day === day ? record : null
  return {
    day, best:Math.max(previous?.best || 0, score),
    correct:Math.max(previous?.correct || 0, correct),
    attempts:(previous?.attempts || 0)+1,
    bestEver:Math.max(record?.bestEver || 0, score)
  }
}

export function medal(correct) {
  return correct === 6 ? 'Oro' : correct >= 4 ? 'Plata' : correct >= 2 ? 'Bronce' : ''
}
