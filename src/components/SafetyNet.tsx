import { Component, type ErrorInfo, type ReactNode } from 'react'
import { t } from '../lib/words'

interface Props {
  /** Changing this (the page address) clears the problem, so one bad page never traps the fan. */
  resetKey: string
  children: ReactNode
}

interface State {
  broken: boolean
  page: string
}

/**
 * Catches a page that breaks while drawing. Without it one bad game would leave the whole app blank;
 * with it the fan sees what happened and can carry on.
 */
export class SafetyNet extends Component<Props, State> {
  state: State = { broken: false, page: this.props.resetKey }

  static getDerivedStateFromError(): Partial<State> {
    return { broken: true }
  }

  static getDerivedStateFromProps(props: Props, state: State): Partial<State> | null {
    return props.resetKey === state.page ? null : { broken: false, page: props.resetKey }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[pitchside] page failed', error, info.componentStack)
  }

  render(): ReactNode {
    if (!this.state.broken) return this.props.children
    return (
      <div className="card empty safety-net" role="alert">
        <h2>{t('Something went wrong here')}</h2>
        <p>{t('Your teams and apps are safe. Try this page again, or go back to your week.')}</p>
        <div className="row-gap">
          <button type="button" className="cta wide" onClick={() => this.setState({ broken: false })}>
            {t('Try again')}
          </button>
          {/* A full load, not a link: whatever broke is left behind. */}
          <a className="cta secondary wide" href="/">
            {t('My Week')}
          </a>
        </div>
      </div>
    )
  }
}
