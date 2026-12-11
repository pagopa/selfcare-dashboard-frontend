import { ThemeProvider } from '@mui/material';
import { theme } from '@pagopa/mui-italia';
import { Actions } from '@pagopa/selfcare-common-frontend/lib/utils/constants';
import { render, screen, waitFor } from '@testing-library/react';
import { createMemoryHistory } from 'history';
import { Provider } from 'react-redux';
import Router from '../utils/HistoryRouter';
import { Mock } from 'vitest';
import App from '../App';
import { verifyMockExecution as verifyLoginMockExecution } from '../__mocks__/@pagopa/selfcare-common-frontend/decorators/withLogin';
import { verifyMockExecution as verifyPartiesMockExecution } from '../decorators/__mocks__/withParties';
import { verifyMockExecution as verifySelectedPartyMockExecution } from '../decorators/__mocks__/withSelectedParty';
import { useIsPagoPaUser } from '../hooks/useIsPagoPaUser';
import { BaseParty } from '../model/Party';
import { createStore } from '../redux/store';
import { getPermissionsAdminService } from '../services/adminService';
import { mockedBaseParties } from '../services/__mocks__/partyService';

vi.mock('@pagopa/selfcare-common-frontend/lib/decorators/withLogin', async () => {
  const actual = await vi.importActual(
    '../__mocks__/@pagopa/selfcare-common-frontend/decorators/withLogin'
  );
  return {
    default: (actual as any).default,
    __esModule: true,
  };
});
vi.mock('../decorators/withParties');
vi.mock('../decorators/withSelectedParty');
vi.mock('../hooks/useIsPagoPaUser', () => ({ useIsPagoPaUser: vi.fn(() => false) }));
vi.mock('../services/adminService', () => ({
  getPermissionsAdminService: vi.fn(() => Promise.resolve({ items: [] })),
}));
vi.mock('../pages/dashboardOverview/DashboardOverview', () => ({
  default: () => <div>Dashboard overview content</div>,
}));
vi.mock('../pages/documents/list/DashboardDocumentsPage', () => ({
  default: () => <div>Dashboard documents content</div>,
}));
vi.mock('../pages/dashboard/hooks/useDocumentsVisibility', () => ({
  useDocumentsSectionVisibility: () => true,
}));

const renderApp = (
  injectedStore?: ReturnType<typeof createStore>,
  injectedHistory?: ReturnType<typeof createMemoryHistory>
) => {
  const store = injectedStore || createStore();
  const history = injectedHistory || createMemoryHistory();
  render(
    <ThemeProvider theme={theme}>
      <Router history={history}>
        <Provider store={store}>
          <App />
        </Provider>
      </Router>
    </ThemeProvider>
  );
  return { store, history };
};

test('Test rendering', () => {
  const { store } = renderApp();
  verifyLoginMockExecution(store.getState());
  verifyPartiesMockExecution(store.getState());
});

test('Test rendering dashboard parties loaded', () => {
  const history = createMemoryHistory();
  history.push('/dashboard/6');

  const { store } = renderApp(undefined, history);

  verifyLoginMockExecution(store.getState());
  const partiesList = store.getState().parties.list;

  if (partiesList) {
    const cleanedParties = partiesList.map(({ urlLogo, ...rest }: BaseParty) => rest);
    const cleanedMockedParties = mockedBaseParties.map(({ urlLogo, ...rest }: BaseParty) => rest);
    expect(cleanedParties).toEqual(cleanedMockedParties);
  } else {
    console.log('Parties list is undefined');
  }
});

test('Test routing ', async () => {
  const { history, store } = renderApp();

  await waitFor(() => expect(history.location.pathname).toBe('/dashboard/party-selection'));

  await waitFor(() => history.push('/dashboard/1'));
  expect(history.location.pathname).toBe('/dashboard/1');

  verifySelectedPartyMockExecution(store.getState());
});

test.each([
  ['/dashboard/1', 'Dashboard overview content'],
  ['/dashboard/1/documents', 'Dashboard documents content'],
])('renders real dashboard routing through App at %s', async (path, content) => {
  renderApp(undefined, createMemoryHistory({ initialEntries: [path] }));
  expect(await screen.findByText(content)).toBeInTheDocument();
});

describe('PagoPA admin routes', () => {
  beforeEach(() => {
    (useIsPagoPaUser as Mock).mockReturnValue(true);
  });

  afterEach(() => {
    (useIsPagoPaUser as Mock).mockReturnValue(false);
  });

  test('redirects unknown paths to the admin search', async () => {
    const history = createMemoryHistory();
    history.push('/unknown');
    renderApp(undefined, history);

    await waitFor(() => expect(history.location.pathname).toBe('/dashboard/admin/search'));
  });

  test('renders the admin area inside the dashboard shell and loads the admin permissions', async () => {
    const history = createMemoryHistory();
    history.push('/dashboard/admin/search');
    const { store } = renderApp(undefined, history);

    expect(await screen.findByTestId('federation-mock')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Adesioni' })).toBeInTheDocument();
    await waitFor(() => expect(store.getState().adminRoles.status).toBe('succeeded'));
    expect(getPermissionsAdminService).toHaveBeenCalled();
    expect(store.getState().parties.selected).toBeUndefined();
  });

  test('renders the onboarding detail full page and reloads the admin permissions', async () => {
    (getPermissionsAdminService as Mock).mockClear();
    vi.mocked(getPermissionsAdminService).mockResolvedValueOnce({
      items: [{ productId: 'prod-io', role: 'admin', permissions: [Actions.ManageAccountPage] }],
    });
    const history = createMemoryHistory();
    history.push('/dashboard/admin/onboarding/token-1');
    const { store } = renderApp(undefined, history);

    expect(await screen.findByTestId('federation-mock')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Adesioni' })).not.toBeInTheDocument();
    await waitFor(() => expect(store.getState().adminRoles.status).toBe('succeeded'));
    expect(getPermissionsAdminService).toHaveBeenCalledTimes(1);
    expect(store.getState().permissions.productPermissions).toEqual([
      { productId: 'prod-io', actions: [Actions.ManageAccountPage] },
    ]);
  });
});
