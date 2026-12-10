import {
  ErrorBoundary,
  LoadingOverlay,
  UnloadEventHandler,
  UserNotifyHandle,
} from '@pagopa/selfcare-common-frontend/lib';
import withLogin from '@pagopa/selfcare-common-frontend/lib/decorators/withLogin';
import { Route, Routes } from 'react-router';
import Layout from './components/Layout/Layout';
import routes, { RoutesObject } from './routes';

const buildRoutes = (rs: RoutesObject): Array<React.ReactElement> =>
  Object.values(rs).flatMap(({ path, exact, component: Component, subRoutes }, i) => [
    ...(Component
      ? [
          <Route
            key={`${path}-${i}`}
            path={exact === false && !path.includes('*') ? `${path.replace(/\/$/, '')}/*` : path}
            element={<Component />}
          />,
        ]
      : []),
    ...(subRoutes ? buildRoutes(subRoutes) : []),
  ]);

const App = () => (
  <ErrorBoundary>
    <Layout>
      <LoadingOverlay />
      <UserNotifyHandle />
      <UnloadEventHandler />

      <Routes>{buildRoutes(routes)}</Routes>
    </Layout>
  </ErrorBoundary>
);

export default withLogin(App);
