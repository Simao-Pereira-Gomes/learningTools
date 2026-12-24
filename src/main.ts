import { mount } from 'svelte'
import App from './site/App.svelte'
import { applyTheme, chosenTheme } from './site/theme'
import './site/theme.css'

// Before mounting, so a chosen theme is there from the first paint of the app.
const theme = chosenTheme()
if (theme) applyTheme(theme)

mount(App, { target: document.getElementById('app')! })
