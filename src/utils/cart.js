// Ghép giỏ ({ optionId: số lượng }) với bảng giá mới nhất:
// lines = món đặt được (giá hiện tại), unavailable = món đã bị gỡ hoặc tạm hết.
export function cartLines(quantities, menu) {
  const byOption = new Map()
  for (const category of menu?.categories ?? []) {
    for (const product of category.products) {
      for (const option of product.options) byOption.set(String(option.id), { option, product })
    }
  }

  const lines = []
  const unavailable = []
  for (const [optionId, quantity] of Object.entries(quantities)) {
    const found = byOption.get(optionId)
    if (!found) unavailable.push({ optionId, quantity, reason: 'gone' })
    else if (found.product.isSoldOut) unavailable.push({ ...found, optionId, quantity, reason: 'soldOut' })
    else lines.push({ ...found, quantity, lineTotal: found.option.price * quantity })
  }

  return {
    lines,
    unavailable,
    total: lines.reduce((sum, line) => sum + line.lineTotal, 0),
    count: lines.reduce((sum, line) => sum + line.quantity, 0),
  }
}
