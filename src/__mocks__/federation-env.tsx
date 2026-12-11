import { useMemo } from 'react';
import { useLocation } from 'react-router';
import { DashboardAdminMicrofrontendProps } from '../microcomponents/dashboardMicrocomponentsUtils';

const FederationMock = () => <div data-testid="federation-mock" />;

const AdminRoutesMock = ({
  decorators,
}: {
  decorators: NonNullable<DashboardAdminMicrofrontendProps['decorators']>;
}) => {
  const { pathname } = useLocation();
  const AdminPage = useMemo(() => decorators.withAdminPermissions(FederationMock), [decorators]);
  return <AdminPage key={pathname} />;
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
