import { render } from 'preact';
import { App } from './ui/App';
import { loadState } from './store/store';
import './ui/styles.css';

void loadState();
render(<App />, document.getElementById('app')!);
