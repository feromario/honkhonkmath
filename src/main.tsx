import { StrictMode } from 'react'            // import mode for dev-time checks to help reveal problems
import { createRoot } from 'react-dom/client' // import function to connect react app to DOM elements (document object model)
import './index.css'                          // import global styles for the entire application

// react treats capitalized jsx tags as components
import App from './App.tsx'                   // import the top-level react component

createRoot(document.getElementById('root')!).render( // creates react root at the html root element
  <StrictMode> {/*wraps the app in react's development checks*/}
    <App />    {/*renders the top-level App component*/}
  </StrictMode>,
)
