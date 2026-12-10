import { CssBaseline, ThemeProvider } from '@mui/material';
import { theme } from '@pagopa/mui-italia';
import '@pagopa/selfcare-common-frontend/index.css';
import LoadingOverlay from '@pagopa/selfcare-common-frontend/lib/components/Loading/LoadingOverlay';
import { CONFIG } from '@pagopa/selfcare-common-frontend/lib/config/env';
import { withOnSuccess } from '@pagopa/selfcare-common-frontend/lib/utils/login-utils';
import React from 'react';
import ReactDOM from 'react-dom/client';
import { Provider } from 'react-redux';
import HistoryRouter from './utils/HistoryRouter';
import { history } from './utils/history';
import App from './App';
import './consentAndAnalyticsConfiguration';
import './index.css';
import './locale';
import { store } from './redux/store';
import { MOCK_USER } from './utils/constants';
import { ENV } from './utils/env';
import { getLoginUrlForPath } from './utils/login';

// eslint-disable-next-line functional/immutable-data
CONFIG.MOCKS.MOCK_USER = MOCK_USER;
// eslint-disable-next-line functional/immutable-data
CONFIG.URL_FE.LOGIN = withOnSuccess(getLoginUrlForPath(location.pathname));
// eslint-disable-next-line functional/immutable-data
CONFIG.URL_FE.LOGOUT = ENV.URL_FE.LOGOUT;
// eslint-disable-next-line functional/immutable-data
CONFIG.URL_FE.ASSISTANCE = ENV.URL_FE.ASSISTANCE;

const root = ReactDOM.createRoot(document.getElementById('root') as HTMLElement);
root.render(
  <React.StrictMode>
    <Provider store={store}>
      <HistoryRouter history={history} store={store}>
        <ThemeProvider theme={theme}>
          <CssBaseline />
          <App />
          <LoadingOverlay />
        </ThemeProvider>
      </HistoryRouter>
    </Provider>
  </React.StrictMode>
);
