import { useId, useState } from 'react'
import { Icon } from '../components/Icon.jsx'
import { useText } from '../i18n.js'
import { readPhoto } from '../photo.js'
import { findItems, itemById, POPULAR, readGuess, STREAMS } from '../waste.js'

/** The search box with matching items below it. Also used on the home page. */
export function SortSearch({ onPick }) {
  const { lang, t } = useText()
  const [text, setText] = useState('')
  const id = useId()
  const found = findItems(text)
  const list = text.trim() ? found : POPULAR.map(itemById)
  const pick = (item) => {
    setText('')
    onPick(item.id)
  }
  return (
    <form className="sort-search" role="search" onSubmit={(e) => { e.preventDefault(); if (found[0]) pick(found[0]) }}>
      <label htmlFor={id}>{t('sortSearch')}</label>
      <div className="search-box"><Icon name="search" /><input id={id} type="search" autoComplete="off" placeholder={t('sortEg')} value={text} onChange={(e) => setText(e.target.value)} /></div>
      <div aria-live="polite">
        {!text.trim() && <p className="small">{t('sortPopular')}</p>}
        {list.length === 0 && <p>{t('sortNone')}</p>}
        <div className="chips">{list.map((item) => <button type="button" key={item.id} onClick={() => pick(item)}>{item[lang]}</button>)}</div>
      </div>
    </form>
  )
}

const Answer = ({ item }) => {
  const { lang, t } = useText()
  return (
    <section className={`answer ${item.stream}`} aria-live="polite" key={item.id}>
      <Icon name={item.stream} />
      <div>
        <p className="item">{item[lang]}</p>
        <h2>{t(item.stream)}</h2>
        <p className="where">{t(`${item.stream}Bin`)}</p>
        {item.tip && <p>{t(item.tip)}</p>}
      </div>
    </section>
  )
}

export default function SortPage({ detail }) {
  const { lang, t } = useText()
  const [photo, setPhoto] = useState(null)
  // 'looking', 'guess', 'unsure', 'failed', or a message about the file
  const [state, setState] = useState(null)
  const [guesses, setGuesses] = useState([])
  const item = itemById(detail)
  const pick = (id) => { location.hash = `sort-${id}` }

  async function look(event) {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return
    location.hash = 'sort'
    setGuesses([])
    let image
    try {
      image = await readPhoto(file)
    } catch (problem) {
      setPhoto(null)
      return setState(problem.message)
    }
    setPhoto(image)
    setState('looking')
    try {
      const { recognise } = await import('../classifier.js')
      const found = readGuess(await recognise(image))
      setGuesses(found)
      setState(found.length ? 'guess' : 'unsure')
      // "trash" covers items from different bins, so there the person has to choose.
      if (found.length && found[0].kind !== 'trash') pick(found[0].items[0].id)
    } catch (problem) {
      console.error('Photo recognition failed.', problem)
      setState('failed')
    }
  }

  return (
    <main className="page sort-page">
      <div className="sort-ask">
        <h1>{t('sortTitle')}</h1>
        <SortSearch onPick={pick} />
        <div className="field">
          <label className="button dark file"><Icon name="camera" />{t('sortPhoto')}<input type="file" accept="image/*" disabled={state === 'looking'} onChange={look} /></label>
          <p className="quiet">{t('sortPhotoNote')}</p>
        </div>
      </div>

      <div className="sort-result">
        {state && (
          <div className="seen">
            {photo && <img src={photo} alt={t('sortYourPhoto')} />}
            <div aria-live="polite">
              <p className={state === 'failed' || state.startsWith('err') ? 'error' : undefined}>
                {t({ looking: 'sortLooking', guess: 'sortGuess', unsure: 'sortUnsure', failed: 'sortFailed' }[state] ?? state)}
              </p>
              {state === 'looking' && <span className="working" aria-hidden="true" />}
              {guesses.map((g) => (
                <div key={g.kind} className="guess">
                  <p><strong>{t(`kind_${g.kind}`)}</strong> <span>{t('sortSure', { n: Math.round(Math.min(0.99, g.score) * 100) })}</span></p>
                  <div className="chips">{g.items.map((i) => <button key={i.id} aria-pressed={i.id === detail} onClick={() => pick(i.id)}>{i[lang]}</button>)}</div>
                </div>
              ))}
            </div>
          </div>
        )}
        {item && <Answer item={item} />}
        {item && <a href="#points">{t('sortLog')}</a>}
        <section className="four">
          <h2>{t('sortFour')}</h2>
          <ul>
            {STREAMS.map((s) => (
              <li key={s} className={`${s}${item?.stream === s ? ' on' : ''}`}>
                <Icon name={s} />
                <div><h3>{t(s)}</h3><p>{t(`${s}Text`)}</p></div>
                <span className="bin-name">{t(`${s}Bin`)}</span>
              </li>
            ))}
          </ul>
          <p className="quiet">{t('sortRules')}</p>
        </section>
      </div>
    </main>
  )
}
