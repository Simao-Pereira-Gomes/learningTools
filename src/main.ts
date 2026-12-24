import { mount } from 'svelte'
import App from './site/App.svelte'
import './site/theme.css'

mount(App, { target: document.getElementById('app')! })
