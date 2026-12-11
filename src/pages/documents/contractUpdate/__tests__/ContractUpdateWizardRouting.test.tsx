import { act, screen } from '@testing-library/react';
import { setProductPermissions } from '@pagopa/selfcare-common-frontend/lib/redux/slices/permissionsSlice';
import { createMemoryHistory } from 'history';
import { Route, Routes } from 'react-router';
import Layout from '../../../../components/Layout/Layout';
import routes from '../../../../routes';
import { createStore } from '../../../../redux/store';
import { partiesActions } from '../../../../redux/slices/partiesSlice';
import { mockedParties } from '../../../../services/__mocks__/partyService';
import { renderWithProviders } from '../../../../utils/test-utils';
import { UPDATE_CONTRACT_ACTION } from '../../list/productUtils';

vi.mock('../../../../decorators/withParties');
vi.mock('../../../../decorators/withSelectedParty', () => ({
  default: (Component: React.ComponentType<any>) => Component,
}));
vi.mock('../../../dashboard/Dashboard', () => ({
  default: () => <nav aria-label="Dashboard side menu" />,
}));
vi.mock('@pagopa/selfcare-common-frontend/lib', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@pagopa/selfcare-common-frontend/lib')>()),
  Header: ({ withSecondHeader }: { withSecondHeader: boolean }) => (
    <header>
      Header principale
      {withSecondHeader && <div>Header ente</div>}
    </header>
  ),
  Footer: () => <footer>Footer</footer>,
}));

test('routes outside the dashboard shell and hides only the secondary header during the wizard', () => {
  const history = createMemoryHistory({
    initialEntries: ['/dashboard/party-1/documents/product-1/update-contract'],
  });
  const store = createStore();
  store.dispatch(
    partiesActions.setPartySelected({
      ...mockedParties[0],
      partyId: 'party-1',
      products: [
        {
          ...mockedParties[0].products[0],
          productId: 'product-1',
          userProductActions: [UPDATE_CONTRACT_ACTION],
        },
      ],
    })
  );
  store.dispatch(
    setProductPermissions([{ productId: 'product-1', actions: [UPDATE_CONTRACT_ACTION] }])
  );
  renderWithProviders(
    <Layout>
      <Routes>
        {Object.values(routes).map(({ path, exact, component: Component }) => (
          <Route
            key={path}
            path={exact === false && !path.includes('*') ? `${path.replace(/\/$/, '')}/*` : path}
            element={Component ? <Component /> : null}
          />
        ))}
      </Routes>
    </Layout>,
    store,
    history
  );

  expect(screen.getByRole('heading', { level: 1, name: 'Dati dell’ente' })).toBeInTheDocument();
  expect(screen.getByText('Header principale')).toBeInTheDocument();
  expect(screen.getByText('Footer')).toBeInTheDocument();
  expect(screen.queryByText('Header ente')).not.toBeInTheDocument();
  expect(screen.queryByRole('navigation', { name: 'Dashboard side menu' })).not.toBeInTheDocument();

  act(() => history.push('/dashboard/party-1/documents'));
  expect(screen.getByText('Header ente')).toBeInTheDocument();
  expect(screen.getByRole('navigation', { name: 'Dashboard side menu' })).toBeInTheDocument();
});
