const seeds = {
  Food: 'swiggy zomato cafe restaurant grocery groceries coffee lunch dinner milk bakery',
  Travel: 'uber ola petrol fuel irctc metro bus cab train flight',
  Housing: 'rent apartment maintenance hostel housing',
  Bills: 'airtel electricity wifi internet phone recharge water jio',
  Shopping: 'amazon flipkart clothes myntra shoes shopping',
  Leisure: 'netflix cinema movie spotify steam games concert',
  Health: 'hospital pharmacy doctor gym medical clinic',
  Other: ''
}
const categories = Object.keys(seeds)
const tokens = s => s.toLowerCase().match(/[\p{L}\p{M}]+/gu) || []

// Multinomial naive Bayes with equal class priors and add-one smoothing.
function predict(name, rows = []) {
  const counts = categories.map(c => tokens(seeds[c]))
  for (const row of rows) {
    if (row.manual && row.amount < 0) {
      const words = tokens(row.name)
      counts[categories.indexOf(row.cat)].push(...words, ...words, ...words)
    }
  }
  const vocab = new Set(counts.flat())
  const known = tokens(name).filter(w => vocab.has(w))
  if (!known.length) return 'Other'
  const scores = counts.map(bag => known.reduce((sum,w) =>
    sum + Math.log((1 + bag.filter(t => t === w).length)/(vocab.size + bag.length)), 0))
  const best = Math.max(...scores)
  return scores.filter(s => s === best).length === 1 ? categories[scores.indexOf(best)] : 'Other'
}
function entry(date, name, amount, cat, rows) {
  name = name.trim()
  if (!name || name.length > 100 || !/^\d{4}-\d\d-\d\d$/.test(date) ||
      !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0,10) !== date ||
      !/^-?\d{1,9}(\.\d{1,2})?$/.test(amount) || !Number(amount))
    throw Error('Check date, description and non-zero amount (up to two decimals).')
  const paise = Math.round(Number(amount)*100)
  if (cat && !(paise > 0 ? cat === 'Income' : categories.includes(cat))) throw Error('Invalid category for amount.')
  return {date,name,amount:paise,cat:paise>0?'Income':cat||predict(name,rows),manual:!!cat}
}
function parseCSV(text, rows) {
  const [header,...lines] = text.trim().split(/\r?\n/)
  if (!/^date,description,amount(,category)?$/i.test(header) || !lines.length)
    throw Error('Use date,description,amount with optional category.')
  return lines.map((line,i)=>{
    try {
      const fields = []
      let rest = line + ','
      while (rest) {
        const match = /^(?:"((?:[^"]|"")*)"|([^",]*)),/.exec(rest)
        if (!match) throw Error('Invalid quoting.')
        fields.push((match[1] ?? match[2]).replaceAll('""','"').trim())
        rest = rest.slice(match[0].length)
      }
      if (fields.length !== header.split(',').length) throw Error('Check column count.')
      return entry(fields[0],fields[1],fields[2],fields[3]||'',rows)
    } catch(e) { throw Error('Row '+(i+2)+' — '+e.message) }
  })
}
function totals(rows,month) {
  let income=0,spent=0
  for(const r of rows) if(r.date.startsWith(month)) {
    if(r.amount>0) income+=r.amount
    else spent-=r.amount
  }
  return {income,spent,net:income-spent}
}
if(typeof module !== 'undefined') module.exports={predict,entry,parseCSV,totals}
