import { Fragment, useEffect, useState } from 'react'
import { Link, useOutletContext, useSearchParams } from 'react-router'
import { getErrorMessage } from '../../api/client.js'
import { createImport, getImports, undoImport } from '../../api/imports.js'
import { getProducts, setProductStatus } from '../../api/products.js'
import ApiState from '../../components/ApiState.jsx'
import DateField from '../../components/DateField.jsx'
import Field from '../../components/Field.jsx'
import Icon from '../../components/Icon.jsx'
import MoneyInput from '../../components/MoneyInput.jsx'
import useApi from '../../hooks/useApi.js'
import usePageTitle from '../../hooks/usePageTitle.js'
import { addDaysIso, formatDate, formatPrice, groupDigits, isoFromVn, marginPercent, todayIso, toDigits } from '../../utils/format.js'
import { readJson, STORAGE_KEYS, writeJson } from '../../utils/storage.js'

const todayVn = () => formatDate(todayIso())

// Loại hàng trên phiếu. "Goods" là thứ có trong bảng giá; ba loại còn lại chỉ ghi tiền chi, khách không thấy.
const GROUPS = [
  { key: 'Goods', label: 'Hoa, hàng bán' },
  { key: 'Supply', label: 'Vật tư, nguyên liệu', hint: 'vd: giấy gói, ruy băng, xốp cắm' },
  { key: 'Equipment', label: 'Kệ, dụng cụ', hint: 'vd: kệ sắt, kéo, xô đựng hoa' },
  { key: 'Other', label: 'Chi phí khác', hint: 'vd: tiền xe chở hàng' },
]
const groupLabel = (key) => GROUPS.find((group) => group.key === key)?.label ?? key
const amountOf = (line) => Number(line.quantity || 0) * Number(line.cost || 0)
const receiptAmount = (line) => line.quantity * (line.costPrice ?? 0)

// Nhập hàng: lập phiếu gồm đồ vừa mua về (số lượng, giá), xem tổng tiền rồi lưu, chia theo loại.
// Giá bán chỉ đổi khi gõ giá mới vào dòng hàng bán. App không đếm tồn kho.
export default function Restock() {
  const { newCount } = useOutletContext()
  usePageTitle('Nhập hàng', newCount > 0 ? `(${newCount})` : '')
  const products = useApi(getProducts)
  const receipts = useApi(getImports)

  // Phiếu đang ghi dở được giữ lại (kể cả khi sang trang thêm mặt hàng mới rồi quay về).
  const [draft] = useState(() => readJson(STORAGE_KEYS.slip, null, sessionStorage))
  const [lines, setLines] = useState(draft?.lines ?? []) // [{ key, group, optionId?, name?, quantity, cost, sale }]
  const [info, setInfo] = useState(draft?.info ?? { dateText: todayVn(), supplier: '' })
  // ?moi=1 là đang ghi phiếu; nhờ vậy nút Quay lại của điện thoại về đúng danh sách phiếu.
  const [params, setParams] = useSearchParams()
  const editing = params.get('moi') === '1'
  const [group, setGroup] = useState('Supply')
  const [name, setName] = useState('') // tên vật tư / đồ dùng đang gõ
  const [extraOpen, setExtraOpen] = useState(false)
  const [showAll, setShowAll] = useState(false)
  const [query, setQuery] = useState('')
  const [reopen, setReopen] = useState(true)
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState({ text: '', bad: false })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    writeJson(STORAGE_KEYS.slip, lines.length > 0 ? { lines, info } : null, sessionStorage)
  }, [lines, info])

  const choices = (products.data ?? []).flatMap((product) => product.options.map((option) => ({ product, option })))
  const choiceOf = (optionId) => choices.find((choice) => choice.option.id === optionId)
  const keyword = query.trim().toLowerCase()
  // Món hay mua (vừa nhập gần đây) đứng đầu, để thường chỉ cần chạm là xong.
  const recent = (receipts.data ?? []).flatMap((receipt) => receipt.lines).map((line) => line.optionId)
  const rank = ({ option }) => (recent.indexOf(option.id) + 1 || recent.length + 1)
  const matched = choices.filter(({ product }) => `${product.name} ${product.flowers}`.toLowerCase().includes(keyword)).sort((x, y) => rank(x) - rank(y))
  const found = keyword || showAll ? matched : matched.slice(0, 6)

  // Dòng hàng bán đã bị xóa khỏi bảng giá (phiếu ghi dở từ trước) thì bỏ.
  const rows = lines.map((line) => ({ ...line, ...(line.optionId && choiceOf(line.optionId)) })).filter((row) => !row.optionId || row.option)
  const total = rows.reduce((sum, row) => sum + amountOf(row), 0)
  const soldOut = [...new Map(rows.filter((row) => row.product?.isSoldOut).map((row) => [row.product.id, row.product])).values()]
  // Phiếu có số lượng mới là phiếu nhập (sửa giá trong thông tin hàng không tính).
  const history = (receipts.data ?? []).filter((receipt) => receipt.lines.some((line) => line.quantity > 0))
  const month = todayIso().slice(0, 7)
  const monthLines = history.filter((receipt) => receipt.importDate.startsWith(month)).flatMap((receipt) => receipt.lines)
  const monthTotals = GROUPS.map((item) => ({ ...item, total: monthLines.filter((line) => line.group === item.key).reduce((sum, line) => sum + receiptAmount(line), 0) })).filter((item) => item.total > 0)
  // Tên vật tư đã từng nhập, để gõ vài chữ là chọn lại được.
  const pastNames = [...new Set((receipts.data ?? []).flatMap((receipt) => receipt.lines).filter((line) => line.group === group).map((line) => line.itemName))]

  function addLine(line) {
    setMessage({ text: '', bad: false })
    setLines((current) => [...current, line])
    // đợi dòng mới hiện ra rồi đưa con trỏ vào ô giá
    setTimeout(() => document.getElementById(`cost-${line.key}`)?.focus())
  }

  // Chạm lần đầu thêm 1, chạm nữa thì cộng thêm (giống chọn hàng ở app bán hàng).
  function add({ option }) {
    const key = `o${option.id}`
    setMessage({ text: '', bad: false })
    setQuery('')
    setLines((current) =>
      current.some((line) => line.optionId === option.id)
        ? current.map((line) => (line.optionId === option.id ? { ...line, quantity: String(Number(line.quantity || 0) + 1) } : line))
        : [...current, { key, group: 'Goods', optionId: option.id, quantity: '1', cost: option.costPrice != null ? String(option.costPrice) : '', sale: '' }],
    )
  }

  function start() {
    setMessage({ text: '', bad: false })
    setParams({ moi: '1' })
    window.scrollTo(0, 0)
  }

  const back = () => setParams({}, { replace: true })

  function addExtra() {
    const itemName = name.trim()
    if (!itemName) return
    addLine({ key: `x${Date.now()}`, group, name: itemName, quantity: '1', cost: '', sale: '' })
    setName('')
    setExtraOpen(false)
  }

  const change = (key, field, value) => setLines((current) => current.map((line) => (line.key === key ? { ...line, [field]: value } : line)))
  const remove = (key) => setLines((current) => current.filter((line) => line.key !== key))

  async function submit(event) {
    event.preventDefault()
    const importDate = isoFromVn(info.dateText)
    const today = todayIso()
    const wrong = {}
    if (!importDate) wrong.importDate = 'Nhập ngày dạng dd/mm/yyyy.'
    else if (importDate > today) wrong.importDate = 'Ngày không được ở tương lai.'
    else if (importDate < addDaysIso(today, -365)) wrong.importDate = 'Chỉ ghi lùi tối đa một năm.'
    for (const row of rows) {
      if (!(Number(row.quantity) > 0)) wrong[`quantity-${row.key}`] = 'Nhập số lượng.'
      if (row.cost === '') wrong[`cost-${row.key}`] = 'Nhập giá nhập.'
      if (row.sale !== '' && Number(row.sale) < 500) wrong[`sale-${row.key}`] = 'Tối thiểu 500đ.'
    }
    setErrors(wrong)
    setMessage({ text: '', bad: false })
    if (Object.keys(wrong).length > 0) {
      document.getElementById(Object.keys(wrong)[0])?.focus()
      return
    }

    setSaving(true)
    try {
      const receipt = await createImport({
        importDate,
        supplier: info.supplier.trim() || null,
        note: null,
        lines: rows.map((row) => ({
          ...(row.optionId ? { optionId: row.optionId, salePrice: row.sale !== '' ? Number(row.sale) : row.option.price } : { group: row.group, name: row.name, salePrice: 0 }),
          quantity: Number(row.quantity),
          costPrice: Number(row.cost),
        })),
      })
      setLines([])
      setInfo({ dateText: todayVn(), supplier: '' })
      let text = `Đã lưu phiếu ${receipt.code}: ${formatPrice(receipt.totalCost)}.`
      if (reopen && soldOut.length > 0) {
        try {
          await Promise.all(soldOut.map((product) => setProductStatus(product.id, { isSoldOut: false, isHidden: product.isHidden })))
          text += ' Hàng đang tạm hết đã được mở bán lại.'
        } catch {
          text += ' Chưa mở bán lại được hàng tạm hết, hãy mở ở mục Hàng và giá.'
        }
      }
      setMessage({ text, bad: false })
      back()
      products.reload()
      receipts.reload()
      window.scrollTo(0, 0)
    } catch (failure) {
      setMessage({ text: getErrorMessage(failure), bad: true })
    } finally {
      setSaving(false)
    }
  }

  async function undo(receipt) {
    if (!window.confirm(`Xóa phiếu ${receipt.code}? Giá nhập và giá bán quay về như trước phiếu này.`)) return
    setSaving(true)
    setMessage({ text: '', bad: false })
    try {
      await undoImport(receipt.id)
      products.reload()
      receipts.reload()
    } catch (failure) {
      setMessage({ text: getErrorMessage(failure), bad: true })
      window.scrollTo(0, 0)
    } finally {
      setSaving(false)
    }
  }

  const notice = message.text && (
    <p className={`notice ${message.bad ? 'notice--bad' : 'notice--ok'}`} role={message.bad ? 'alert' : 'status'}>
      {message.text}
    </p>
  )
  const loadState = <ApiState loading={products.loading && !products.data} error={products.data ? null : products.error} onRetry={products.reload} />

  // Màn 1: một nút để ghi lần mua mới, bên dưới là các phiếu đã lưu.
  if (!editing)
    return (
      <div className="restock">
        <div className="page-head">
          <div>
            <h1>Nhập hàng</h1>
            <p className="page-head__sub">Mỗi lần mua hàng cho shop thì ghi một phiếu.</p>
          </div>
        </div>

        {notice}

        <button type="button" className="btn btn--primary restock__start" onClick={start}>
          {rows.length > 0 ? (
            <>Ghi tiếp phiếu đang dở · {rows.length} món</>
          ) : (
            <>
              <Icon name="plus" size={20} /> Ghi lần mua mới
            </>
          )}
        </button>

        {receipts.data && history.length === 0 && <p className="empty">Chưa có phiếu nhập nào.</p>}

      {history.length > 0 && (
        <section aria-labelledby="history-title">
          <h2 id="history-title" className="restock__history-title">
            Phiếu nhập gần đây
          </h2>
          {monthTotals.length > 0 && (
            <dl className="panel restock__month">
              <dt>Chi tháng này</dt>
              <dd>
                <strong>{formatPrice(monthTotals.reduce((sum, item) => sum + item.total, 0))}</strong>
              </dd>
              {monthTotals.map((item) => (
                <Fragment key={item.key}>
                  <dt>{item.label}</dt>
                  <dd>{formatPrice(item.total)}</dd>
                </Fragment>
              ))}
            </dl>
          )}
          <ul className="restock__lines">
            {history.slice(0, 30).map((receipt) => (
              <li key={receipt.id} className="panel">
                <details className="restock__receipt">
                  <summary>
                    <span>
                      <strong>{formatDate(receipt.importDate)}</strong>
                      <small>
                        {receipt.code}
                        {receipt.supplier && ` · ${receipt.supplier}`}
                      </small>
                    </span>
                    <strong>{formatPrice(receipt.totalCost)}</strong>
                  </summary>
                  {GROUPS.filter((item) => receipt.lines.some((line) => line.group === item.key)).map((item) => (
                    <div key={item.key}>
                      <h3>{item.label}</h3>
                      <ul>
                        {receipt.lines
                          .filter((line) => line.group === item.key)
                          .map((line) => (
                            <li key={line.id}>
                              <span>
                                {line.quantity} × {line.itemName} {line.optionName && <small>({line.optionName})</small>}
                              </span>
                              <span>{formatPrice(receiptAmount(line))}</span>
                            </li>
                          ))}
                      </ul>
                    </div>
                  ))}
                  {receipt.canUndo && (
                    <button type="button" className="link-button link-button--danger" disabled={saving} onClick={() => undo(receipt)}>
                      Xóa phiếu này
                    </button>
                  )}
                </details>
              </li>
            ))}
          </ul>
        </section>
      )}
      </div>
    )

  // Màn 2: chạm món vừa mua, sửa số lượng và giá, bấm Hoàn thành.
  return (
    <div className="restock">
      <button type="button" className="link-button restock__back" onClick={back}>
        ‹ Các phiếu nhập
      </button>
      <div className="page-head">
        <div>
          <h1>Phiếu nhập mới</h1>
          <p className="page-head__sub">Chạm vào món vừa mua, sửa số lượng và giá, rồi bấm Hoàn thành.</p>
        </div>
      </div>

      {notice}
      {loadState}

      {products.data && (
        <form onSubmit={submit} noValidate>
          <section className="panel restock__block" aria-labelledby="pick-title">
            <h2 id="pick-title">Mua gì?</h2>
            {choices.length > 0 && (
              <>
                <div className="menu-search">
                  <Icon name="search" size={20} />
                  <input type="search" aria-label="Tìm hàng để thêm vào phiếu" placeholder="Tìm tên hoa, tên hàng..." value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => event.key === 'Enter' && event.preventDefault()} />
                </div>
                <ul className="restock__choices">
                  {found.map((choice) => {
                    const line = lines.find((item) => item.optionId === choice.option.id)
                    return (
                      <li key={choice.option.id}>
                        <button type="button" onClick={() => add(choice)}>
                          <span>
                            {choice.product.name} <small>({choice.option.name})</small>
                            {choice.product.isSoldOut && <span className="badge badge--warn">Tạm hết</span>}
                          </span>
                          {line ? <b className="restock__count">× {line.quantity || 0}</b> : <Icon name="plus" size={18} />}
                        </button>
                      </li>
                    )
                  })}
                  {found.length === 0 && <li className="muted">Không thấy món này. Thêm bằng nút bên dưới.</li>}
                </ul>
                {!keyword && !showAll && matched.length > found.length && (
                  <button type="button" className="link-button" onClick={() => setShowAll(true)}>
                    Xem tất cả {matched.length} món
                  </button>
                )}
              </>
            )}
            <div className="restock__links">
              <button type="button" className="btn btn--light btn--sm" aria-expanded={extraOpen} onClick={() => setExtraOpen((open) => !open)}>
                <Icon name="plus" size={18} /> Giấy gói, kệ, tiền xe...
              </button>
              <Link to="/quan-ly/hoa/moi?ve=nhap-hang" className="btn btn--light btn--sm">
                <Icon name="plus" size={18} /> Hàng bán mới
              </Link>
            </div>
            {extraOpen && (
              <div className="restock__extra">
                <div className="chips" role="group" aria-label="Loại">
                  {GROUPS.slice(1).map((item) => (
                    <button key={item.key} type="button" className="chip chip--small" aria-pressed={group === item.key} onClick={() => setGroup(item.key)}>
                      {item.label}
                    </button>
                  ))}
                </div>
                <label htmlFor="extra-name">Tên món ({GROUPS.find((item) => item.key === group).hint})</label>
                <div>
                  <input
                    id="extra-name"
                    list="past-names"
                    maxLength={120}
                    autoComplete="off"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key !== 'Enter') return
                      event.preventDefault()
                      addExtra()
                    }}
                  />
                  <button type="button" className="btn btn--dark btn--sm" disabled={!name.trim()} onClick={addExtra}>
                    Thêm
                  </button>
                </div>
                <datalist id="past-names">
                  {pastNames.map((item) => (
                    <option key={item} value={item} />
                  ))}
                </datalist>
              </div>
            )}
          </section>

          {rows.length > 0 && (
            <>
              <h2 className="restock__history-title">Đã chọn ({rows.length})</h2>
              <ul className="restock__lines">
                {rows.map((row) => (
                  <Line key={row.key} row={row} errors={errors} change={change} remove={remove} />
                ))}
              </ul>

              <details className="calc" open={errors.importDate ? true : undefined}>
                <summary>
                  Ngày nhập: {info.dateText === todayVn() ? 'hôm nay' : info.dateText}
                  {info.supplier && ` · ${info.supplier}`} (đổi)
                </summary>
                <div className="form__row">
                  <div className={`field ${errors.importDate ? 'field--invalid' : ''}`}>
                    <label htmlFor="importDate">Ngày nhập</label>
                    <DateField id="importDate" value={info.dateText} max={todayIso()} onChange={(dateText) => setInfo((current) => ({ ...current, dateText }))} />
                    {errors.importDate && <span className="field__error">{errors.importDate}</span>}
                  </div>
                  <Field id="supplier" label="Mua ở đâu (không bắt buộc)">
                    <input id="supplier" maxLength={120} placeholder="vd: chợ hoa Đà Lạt" value={info.supplier} onChange={(event) => setInfo((current) => ({ ...current, supplier: event.target.value }))} />
                  </Field>
                </div>
              </details>

              {soldOut.length > 0 && (
                <label className="check">
                  <input type="checkbox" checked={reopen} onChange={(event) => setReopen(event.target.checked)} />
                  Mở bán lại hàng đang tạm hết sau khi lưu
                </label>
              )}

              <div className="save-bar">
                <div className="save-bar__inner">
                  <p className="save-bar__summary">
                    Tổng tiền <strong>{formatPrice(total)}</strong>
                  </p>
                  <button type="submit" className="btn btn--primary" disabled={saving}>
                    {saving ? 'Đang lưu...' : 'Hoàn thành'}
                  </button>
                </div>
              </div>
            </>
          )}
        </form>
      )}
    </div>
  )
}

// Một món trong phiếu: số lượng (− +), giá mua; giá bán và "mua cả bó" chỉ mở khi cần.
function Line({ row, errors, change, remove }) {
  const { key, product, option } = row
  const [saleOpen, setSaleOpen] = useState(row.sale !== '')
  const [bundleOpen, setBundleOpen] = useState(false)
  const [bundle, setBundle] = useState('')
  const unit = option?.unit
  const count = Number(row.quantity || 0)
  const margin = option && row.cost !== '' ? marginPercent(row.sale !== '' ? Number(row.sale) : option.price, Number(row.cost)) : null

  const setCount = (value) => {
    change(key, 'quantity', value)
    if (bundle && Number(value) > 0) change(key, 'cost', String(Math.round(Number(bundle) / Number(value))))
  }
  function setBundlePrice(value) {
    setBundle(value)
    if (value && count > 0) change(key, 'cost', String(Math.round(Number(value) / count)))
  }

  return (
    <li className="panel restock__line">
      <div className="restock__line-head">
        <strong>
          {option ? (
            <>
              {product.name} <small>({option.name})</small>
            </>
          ) : (
            <>
              {row.name} <span className="badge">{groupLabel(row.group)}</span>
            </>
          )}
        </strong>
        <button type="button" className="link-button link-button--danger" onClick={() => remove(key)}>
          Bỏ
        </button>
      </div>

      <div className="restock__inputs">
        <Cell id={`quantity-${key}`} label={unit ? `Số ${unit}` : 'Số lượng'} error={errors[`quantity-${key}`]}>
          <span className="restock__qty">
            <button type="button" aria-label="Bớt một" disabled={count <= 1} onClick={() => setCount(String(count - 1))}>
              −
            </button>
            <input id={`quantity-${key}`} type="text" inputMode="numeric" autoComplete="off" value={row.quantity} onFocus={(event) => event.target.select()} onChange={(event) => setCount(toDigits(event.target.value).slice(0, 5))} />
            <button type="button" aria-label="Thêm một" disabled={count >= 99999} onClick={() => setCount(String(count + 1))}>
              +
            </button>
          </span>
        </Cell>
        <Cell id={`cost-${key}`} label={unit ? `Giá mua 1 ${unit}` : 'Giá 1 cái'} error={errors[`cost-${key}`]}>
          <MoneyInput id={`cost-${key}`} value={row.cost} onChange={(value) => change(key, 'cost', value.slice(0, 9))} />
        </Cell>
        {bundleOpen && (
          <Cell id={`bundle-${key}`} label="Tiền cả bó (tự chia ra giá 1)">
            <MoneyInput id={`bundle-${key}`} value={bundle} onChange={(value) => setBundlePrice(value.slice(0, 9))} />
          </Cell>
        )}
        {saleOpen && option && (
          <Cell id={`sale-${key}`} label="Giá bán mới" error={errors[`sale-${key}`]}>
            <MoneyInput id={`sale-${key}`} value={row.sale} placeholder={groupDigits(String(option.price))} onChange={(value) => change(key, 'sale', value.slice(0, 9))} />
          </Cell>
        )}
      </div>

      {option && (
        <div className="restock__more">
          {!bundleOpen && (
            <button type="button" className="link-button" onClick={() => setBundleOpen(true)}>
              Mua cả bó?
            </button>
          )}
          {!saleOpen && (
            <button type="button" className="link-button" onClick={() => setSaleOpen(true)}>
              Đổi giá bán ({formatPrice(option.price)})
            </button>
          )}
        </div>
      )}

      <p className="restock__sum">
        <span className={margin !== null && margin < 20 ? 'price-row__margin--low' : 'muted'}>{margin !== null && `lãi ${margin}%`}</span>
        <span>
          Thành tiền <strong>{formatPrice(amountOf(row))}</strong>
        </span>
      </p>
    </li>
  )
}

function Cell({ id, label, error, children }) {
  return (
    <div className={`price-input ${error ? 'field--invalid' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {children}
      {error && <span className="field__error">{error}</span>}
    </div>
  )
}
