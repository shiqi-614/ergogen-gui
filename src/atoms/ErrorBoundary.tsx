import React, {ReactNode} from "react";
import styled from "styled-components";
import {colors} from "../ui/theme";
import en from "../i18n/en";
import {Messages, useT} from "../i18n";

// One part of the page that failed to draw, in place of that part only: the rest of the page, and the config
// editor, keep working. It tries again when resetKey changes (the config, the file shown) or on the button.

const Box = styled.div`
  margin: 0.5rem;
  padding: 0.6rem 0.8rem;
  border: 1px solid ${colors.dangerRule};
  border-radius: 0.25rem;
  background: rgba(60, 20, 20, 0.85);
  color: #ffb3ab;
  font-size: 0.85rem;

  strong {
    display: block;
    margin-bottom: 0.25rem;
    color: ${colors.strong};
  }

  code {
    display: block;
    max-height: 6rem;
    overflow: auto;
    white-space: pre-wrap;
    word-break: break-word;
  }

  button {
    margin-top: 0.5rem;
    padding: 0.2rem 0.7rem;
    border: none;
    border-radius: 0.2rem;
    background: ${colors.header};
    color: ${colors.strong};
    font: inherit;
    cursor: pointer;
  }
`;

// what the part is: the message names it in the language picked, the tests by its English name ("the case's parts")
type Area = keyof Messages['boundary']['areas'];

type Props = {
    area: Area,
    resetKey?: unknown,
    children: ReactNode,
};

type State = { error: Error | null };

// for the end-to-end tests: makes the named part fail to draw, to check that only it goes (dev builds only)
const Breaker = ({area}: { area: string }): null => {
    if (import.meta.env.DEV && (window as any).__breakArea === area) throw new Error(`${area} broken on purpose`);
    return null;
};

// what shows in place of the part, in the language picked
const Failed = ({area, error, retry}: { area: Area, error: Error, retry: () => void }): JSX.Element => {
    const t = useT();
    return (
        <Box data-error-boundary={en.boundary.areas[area]}>
            <strong>{t.boundary.cantShow(t.boundary.areas[area])}</strong>
            <code>{error.message || String(error)}</code>
            <button onClick={retry}>{t.boundary.retry}</button>
        </Box>
    );
};

class ErrorBoundary extends React.Component<Props, State> {
    state: State = {error: null};

    static getDerivedStateFromError(error: Error): State {
        return {error};
    }

    componentDidCatch(error: Error, info: React.ErrorInfo) {
        console.error(`${en.boundary.areas[this.props.area]} failed to draw:`, error, info.componentStack);
    }

    componentDidUpdate(previous: Props) {
        if (this.state.error && previous.resetKey !== this.props.resetKey) this.setState({error: null});
    }

    render() {
        const {error} = this.state;
        if (!error) return <><Breaker area={en.boundary.areas[this.props.area]}/>{this.props.children}</>;
        return <Failed area={this.props.area} error={error} retry={() => this.setState({error: null})}/>;
    }
}

export default ErrorBoundary;
