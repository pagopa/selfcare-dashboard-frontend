import { useMemo } from 'react';
import { Route, Switch } from 'react-router-dom';
import { DashboardAdminMicrofrontendProps } from '../microcomponents/dashboardMicrocomponentsUtils';
import { ENV } from '../utils/env';

const FederationMock = () => <div data-testid="federation-mock" />;

const AdminRoutesMock = ({
  decorators,
}: {
  decorators: NonNullable<DashboardAdminMicrofrontendProps['decorators']>;
}) => {
  const AdminPage = useMemo(() => decorators.withAdminPermissions(FederationMock), [decorators]);
  return (
    <Switch>
      <Route
        path={[
          ENV.ROUTES.ADMIN_SEARCH,
          ENV.ROUTES.ADMIN_ONBOARDINGS,
          ENV.ROUTES.ADMIN_PARTY_DETAIL,
        ]}
        exact
      >
        <AdminPage />
      </Route>
      <Route
        path={[`${ENV.ROUTES.ADMIN_SEARCH}/:partyId`, `${ENV.ROUTES.ADMIN_ONBOARDINGS}/:partyId`]}
        exact
      >
        <AdminPage key="party-detail" />
      </Route>
      <Route>
        <FederationMock />
      </Route>
    </Switch>
  );
};

const RemoteMock = ({ decorators }: Partial<DashboardAdminMicrofrontendProps>) =>
  decorators?.withAdminPermissions ? (
    <AdminRoutesMock decorators={decorators} />
  ) : (
    <FederationMock />
  );

export default RemoteMock;

export const RoutingAdmin = FederationMock;
export const RoutingUsers = FederationMock;
export const RoutingGroups = FederationMock;
export const RoutingProductUsers = FederationMock;
