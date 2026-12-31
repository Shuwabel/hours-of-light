export function Kwh({ wh }: { wh: number }) {
  const [whole, rest] = (wh / 1000).toFixed(1).split('.')
  return <>{Number(whole).toLocaleString('en-NG')}<small>.{rest} kWh</small></>
}

export function Naira({ amount }: { amount: number | null }) {
  if (amount === null) return null
  return <><small>₦</small>{Math.round(amount).toLocaleString('en-NG')}</>
}
