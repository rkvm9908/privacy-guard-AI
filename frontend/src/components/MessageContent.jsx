import React from 'react'

function renderInline(text, keyPrefix) {
  const normalized = text
    .replace(/\\\\\*/g, '*')
    .replace(/\\\\_/g, '_')
    .replace(/&#x20;/g, ' ')
  const parts = normalized.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g)
  return parts.map((part, index) => {
    const key = `${keyPrefix}-${index}`
    if (part.startsWith('**') && part.endsWith('**')) return <strong key={key}>{part.slice(2, -2)}</strong>
    if (part.startsWith('`') && part.endsWith('`')) return <code key={key}>{part.slice(1, -1)}</code>
    if (part.startsWith('*') && part.endsWith('*')) return <em key={key}>{part.slice(1, -1)}</em>
    return part
  })
}

export default function MessageContent({ content = '' }) {
  const lines = String(content).replace(/\\r/g, '').split('\\n')
  const blocks = []
  let listItems = []
  let listType = ''

  const flushList = () => {
    if (!listItems.length) return
    const List = listType === 'ordered' ? 'ol' : 'ul'
    blocks.push(<List key={`list-${blocks.length}`}>{listItems}</List>)
    listItems = []
    listType = ''
  }

  lines.forEach((line, index) => {
    const trimmed = line.trim()
    const ordered = trimmed.match(/^\\d+[.)]\\s+(.+)$/)
    const unordered = trimmed.match(/^[-*]\\s+(.+)$/)
    if (ordered || unordered) {
      const nextType = ordered ? 'ordered' : 'unordered'
      if (listType && listType !== nextType) flushList()
      listType = nextType
      listItems.push(<li key={`item-${index}`}>{renderInline((ordered || unordered)[1], `inline-${index}`)}</li>)
      return
    }
    flushList()
    if (!trimmed) return
    const heading = trimmed.match(/^(#{1,3})\\s+(.+)$/)
    if (heading) {
      const Tag = heading[1].length === 1 ? 'h3' : 'h4'
      blocks.push(<Tag key={`heading-${index}`}>{renderInline(heading[2], `inline-${index}`)}</Tag>)
    } else {
      blocks.push(<p key={`paragraph-${index}`}>{renderInline(trimmed, `inline-${index}`)}</p>)
    }
  })
  flushList()
  return <div className="message-content">{blocks}</div>
}
