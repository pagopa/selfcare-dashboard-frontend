import { act, fireEvent, render, screen } from '@testing-library/react';
import { ThemeProvider } from '@mui/material';
import { theme } from '@pagopa/mui-italia';
import { createMemoryHistory } from 'history';
import { t } from 'i18next';
import { Provider } from 'react-redux';
import { Link } from 'react-router';
import UnloadEventHandler from '@pagopa/selfcare-common-frontend/lib/components/UnloadEventHandler';
import {
  appStateActions,
  appStateSelectors,
} from '@pagopa/selfcare-common-frontend/lib/redux/slices/appStateSlice';
import { createStore } from '../../redux/store';
import HistoryRouter from '../HistoryRouter';

test.each(['link', 'back', 'forward', 'replace'])(
  'confirms %s navigation through the shared unload modal',
  (navigation) => {
    const store = createStore();
    const history = createMemoryHistory({
      initialEntries: ['/before', '/edit', '/after'],
      initialIndex: 1,
    });
    render(
      <Provider store={store}>
        <ThemeProvider theme={theme}>
          <HistoryRouter history={history} store={store}>
            <Link to="/after">Leave</Link>
            <UnloadEventHandler />
          </HistoryRouter>
        </ThemeProvider>
      </Provider>
    );
    const navigate = () => {
      if (navigation === 'link') {
        fireEvent.click(screen.getByText('Leave'));
      } else if (navigation === 'replace') {
        act(() => history.replace('/after'));
      } else {
        act(() => history.go(navigation === 'back' ? -1 : 1));
      }
    };
    act(() => store.dispatch(appStateActions.enableUnloadEventInterceptor({})));
    navigate();
    expect(history.location.pathname).toBe('/edit');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: t('common.sessionModal.closeButton') }));
    expect(history.location.pathname).toBe('/edit');

    navigate();
    fireEvent.click(
      screen.getByRole('button', { name: t('common.unloadEventHandler.confirmLabel') })
    );
    expect(history.location.pathname).toBe(navigation === 'back' ? '/before' : '/after');
    expect(appStateSelectors.selectUnloadEventConfiguration(store.getState()).enabled).toBe(false);
    act(() => history.push('/clean'));
    expect(history.location.pathname).toBe('/clean');
  }
);

test('does not ask again when an existing onExit confirmation disables interception before navigation', () => {
  const store = createStore();
  const history = createMemoryHistory({ initialEntries: ['/edit'] });
  render(
    <HistoryRouter history={history} store={store}>
      <div />
    </HistoryRouter>
  );
  act(() => store.dispatch(appStateActions.enableUnloadEventInterceptor({})));
  act(() => {
    store.dispatch(appStateActions.disableUnloadEventInterceptor());
    history.push('/after');
  });
  expect(history.location.pathname).toBe('/after');
  expect(appStateSelectors.selectUnloadEventConfiguration(store.getState()).open).toBe(false);
});
