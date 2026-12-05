import { useState } from 'react'
import { formatPrice, groupDigits, toDigits } from '../utils/format.js'
import Icon from './Icon.jsx'
import MoneyInput from './MoneyInput.jsx'

const MARKUPS = [50, 80, 100]

// Làm tròn lên hàng nghìn cho dễ thu tiền mặt.
const roundUp = (value) => Math.ceil(value / 1000) * 1000

// Một loại hoa trong phiếu nhập: số lượng, giá nhập, giá bán; hiện lãi ngay khi gõ.
export default function ImportLineCard({ line, errors = {}, onChange, onRemove }) {
  const [bulk, setBulk] = useState({ packs: '', perPack: '', packPrice: '' })
  const cost = line.cost ? Number(line.cost) : null
  const sale = line.sale ? Number(line.sale) : null
  const profit = cost !== null && sale !== null ? sale - cost : null
  const id = (name) => `line-${line.key}-${name}`
  const set = (field) => (value) => onChange({ ...line, [field]: value })

  // "Mua 10 bó, mỗi bó 20 cành, 100.000đ một bó" -> 200 cành, giá nhập 5.000đ/cành
  function applyBulk() {
    const packs = Number(bulk.packs)
    const perPack = Number(bulk.perPack)
    const packPrice = Number(bulk.packPrice)
    if (!packs || !perPack || !packPrice) return
    onChange({ ...line, quantity: String(packs * perPack), cost: String(Math.round(packPrice / perPack)) })
  }

  return (
    <li className="import-line panel">
      <div className="import-line__head">
        <div>
          <h3>{line.name}</h3>
          <p className="muted">
            {line.productId
              ? `Hiện bán ${formatPrice(line.currentSale)}/${line.unit}${line.currentCost ? `, nhập gần nhất ${formatPrice(line.currentCost)}` : ''}, còn ${line.stock}`
              : `Loại hoa mới, bán theo ${line.unit}`}
          </p>
        </div>
        <button type="button" className="icon-button" onClick={onRemove} aria-label={`Bỏ ${line.name} khỏi phiếu`}>
          <Icon name="close" size={20} />
        </button>
      </div>

      <div className="import-line__fields">
        <div className={`field ${errors.quantity ? 'field--invalid' : ''}`}>
          <label htmlFor={id('quantity')}>Số {line.unit} nhập</label>
          <input
            id={id('quantity')}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={groupDigits(line.quantity)}
            onChange={(event) => set('quantity')(toDigits(event.target.value).slice(0, 6))}
          />
        </div>
        <div className={`field ${errors.cost ? 'field--invalid' : ''}`}>
          <label htmlFor={id('cost')}>Giá nhập 1 {line.unit}</label>
          <MoneyInput id={id('cost')} value={line.cost} onChange={set('cost')} aria-invalid={errors.cost ? 'true' : undefined} />
          {errors.cost && <span className="field__error" role="alert">{errors.cost}</span>}
        </div>
        <div className={`field ${errors.sale ? 'field--invalid' : ''}`}>
          <label htmlFor={id('sale')}>Giá bán 1 {line.unit}</label>
          <MoneyInput id={id('sale')} value={line.sale} onChange={set('sale')} aria-invalid={errors.sale ? 'true' : undefined} />
          {errors.sale && <span className="field__error" role="alert">{errors.sale}</span>}
        </div>
      </div>

      <div className="import-line__foot">
        <p className={`profit ${profit !== null && profit < 0 ? 'profit--loss' : ''}`} aria-live="polite">
          {profit === null
            ? 'Nhập giá nhập và giá bán để xem lãi.'
            : profit < 0
              ? `Lỗ ${formatPrice(-profit)} mỗi ${line.unit}!`
              : `Lãi ${formatPrice(profit)} mỗi ${line.unit}${cost ? ` (${Math.round((profit / cost) * 100)}%)` : ''}`}
        </p>
        {cost !== null && (
          <div className="markups" role="group" aria-label="Gợi ý giá bán theo tỉ lệ lãi">
            {MARKUPS.map((percent) => (
              <button key={percent} type="button" className="chip chip--small" onClick={() => set('sale')(String(roundUp(cost * (1 + percent / 100))))}>
                +{percent}%
              </button>
            ))}
          </div>
        )}
      </div>

      <details className="bulk">
        <summary>Mua theo bó? Tính giá một {line.unit}</summary>
        <div className="import-line__fields">
          <div className="field">
            <label htmlFor={id('packs')}>Số bó</label>
            <input id={id('packs')} inputMode="numeric" value={bulk.packs} onChange={(e) => setBulk({ ...bulk, packs: toDigits(e.target.value).slice(0, 4) })} />
          </div>
          <div className="field">
            <label htmlFor={id('perPack')}>Số {line.unit} mỗi bó</label>
            <input id={id('perPack')} inputMode="numeric" value={bulk.perPack} onChange={(e) => setBulk({ ...bulk, perPack: toDigits(e.target.value).slice(0, 4) })} />
          </div>
          <div className="field">
            <label htmlFor={id('packPrice')}>Giá một bó</label>
            <MoneyInput id={id('packPrice')} value={bulk.packPrice} onChange={(value) => setBulk({ ...bulk, packPrice: value })} />
          </div>
        </div>
        <button type="button" className="btn btn--outline btn--sm" onClick={applyBulk}>
          Điền vào dòng này
        </button>
      </details>
    </li>
  )
}
