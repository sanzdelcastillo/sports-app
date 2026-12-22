import type { InputHTMLAttributes } from 'react'

/**
 * Every text box in the app. The keyboard's own key says "search" and puts the keyboard away, because results appear
 * while typing. The letters are 16 px (.search in global.css): below that an iPhone zooms the whole page on a tap.
 */
export function SearchBox(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className="search"
      type="search"
      enterKeyHint="search"
      autoCapitalize="off"
      autoCorrect="off"
      autoComplete="off"
      spellCheck={false}
      onKeyDown={(event) => {
        if (event.key === 'Enter') event.currentTarget.blur()
      }}
      {...props}
    />
  )
}
