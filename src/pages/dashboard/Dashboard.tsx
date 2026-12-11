import { CircularProgress, useTheme } from '@mui/material';
import { Actions } from '@pagopa/selfcare-common-frontend/lib/utils/constants';
import { resolvePathVariables } from '@pagopa/selfcare-common-frontend/lib/utils/routes-utils';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useStore } from 'react-redux';
import { Navigate, Route, Routes, matchPath, useParams } from 'react-router';
import { useLocation } from 'react-router';

import { useAppSelector } from '../../redux/hooks';
import { partiesSelectors } from '../../redux/slices/partiesSlice';
import { DASHBOARD_ROUTES } from '../../routes';
import { ENV } from '../../utils/env';
import { history as dashboardHistory } from '../../utils/history';

import withProductRolesMap from '../../decorators/withProductsRolesMap';
import withSelectedParty from '../../decorators/withSelectedParty';
import withSelectedProduct from '../../decorators/withSelectedPartyProduct';
import withSelectedProductRoles from '../../decorators/withSelectedPartyProductAndRoles';
import { useIsPagoPaUser } from '../../hooks/useIsPagoPaUser';

import RemoteRoutingGroups from '../../microcomponents/groups/RemoteRoutingGroups';
import RemoteRoutingProductUsers from '../../microcomponents/users/RemoteRoutingProductUsers';
import RemoteRoutingUsers from '../../microcomponents/users/RemoteRoutingUsers';

import DashboardDelegationsPage from '../dashboardDelegations/DashboardDelegationsPage';
import AddDelegationPage from '../dashboardDelegations/dashboardDelegationsAdd/AddDelegationPage';
import DashboardDocuments from '../documents/list/DashboardDocumentsPage';
import DashboardDocumentsDetail from '../documents/detail/DashboardDocumentsDetailPage';
import DashboardHandleDelegatesPage from '../dashboardHandleDelegatesPage/DashboardHandleDelegatesPage';

import { Party } from '../../model/Party';
import { Product, ProductsMap } from '../../model/Product';
import DashboardShell from './DashboardShell';
import { useDashboardData } from './hooks/useDashboardData';
import { useDocumentsSectionVisibility } from './hooks/useDocumentsVisibility';
import { buildRoutes, getRelativeRoutePath } from './utils/dashboard-utils';

export type DashboardPageProps = {
  party: Party;
  products: Array<Product>;
  activeProducts: Array<Product>;
  productsMap: ProductsMap;
};
export type DashboardDecoratorsType = {
  withProductRolesMap: (WrappedComponent: React.ComponentType<any>) => React.ComponentType<any>;
  withSelectedProduct: (WrappedComponent: React.ComponentType<any>) => React.ComponentType<any>;
  withSelectedProductRoles: (
    WrappedComponent: React.ComponentType<any>
  ) => React.ComponentType<any>;
};

const DocumentsAccess = ({
  party,
  isPagoPa,
  visibility,
  children,
}: {
  party: Party;
  isPagoPa: boolean;
  visibility: boolean | undefined;
  children: React.ReactNode;
}) => {
  const { partyId } = useParams();
  const { t } = useTranslation();
  if (isPagoPa) {
    return <>{children}</>;
  }
  if (party.partyId !== partyId || visibility === undefined) {
    return <CircularProgress aria-label={t('documents.title')} />;
  }
  if (!visibility) {
    return (
      <Navigate
        to={resolvePathVariables(DASHBOARD_ROUTES.OVERVIEW.path, { partyId: partyId ?? '' })}
        replace
      />
    );
  }
  return <>{children}</>;
};

const Dashboard: React.FC = () => {
  const { i18n } = useTranslation();
  const theme = useTheme();

  const location = useLocation();
  const store = useStore();
  const isPagoPa = useIsPagoPaUser();

  const party = useAppSelector(partiesSelectors.selectPartySelected);
  const products = useAppSelector(partiesSelectors.selectPartySelectedProducts);
  const institutionTypes = useAppSelector(partiesSelectors.selectPartySelectedInstitutionTypes);

  const {
    activeOnboardings,
    productsMap,
    activeProducts,
    delegableProducts,
    isPTTheOnlyType,
    isPTOnAnyOnboarding,
    hasDelegation,
    getAllProductsWithPermission,
    hasPermission,
  } = useDashboardData(party, products, institutionTypes);

  const decorators = { withProductRolesMap, withSelectedProduct, withSelectedProductRoles };

  const canAggregatorSeeHandleDelegations = useMemo(() => {
    const aggregatorProduct = activeOnboardings.find(
      (product) =>
        (product as any)?.isAggregator &&
        hasPermission(product.productId || '', Actions.ViewManagedInstitutions)
    );
    return Boolean(aggregatorProduct && hasDelegation);
  }, [activeOnboardings, hasDelegation, hasPermission]);

  const isInvoiceSectionVisible = !!(products ?? []).some(
    (prod) =>
      prod.invoiceable &&
      activeOnboardings.some(
        (partyProd) =>
          partyProd.productId === prod.id && hasPermission(partyProd.productId, Actions.ViewBilling)
      )
  );

  const documentsVisibility = useDocumentsSectionVisibility(party, products, isPagoPa);
  const isDocumentsSectionVisible = documentsVisibility === true;

  const isAddDelegateSectionVisible =
    ENV.DELEGATIONS.ENABLE &&
    delegableProducts.length > 0 &&
    !isPTTheOnlyType &&
    getAllProductsWithPermission(Actions.ViewDelegations).length > 0;

  const canDelegateSeeHandleDelegations =
    delegableProducts.length > 0 &&
    (isPTOnAnyOnboarding || hasDelegation) &&
    getAllProductsWithPermission(Actions.ViewManagedInstitutions).length > 0;

  const isHandleDelegationsVisible =
    canDelegateSeeHandleDelegations || canAggregatorSeeHandleDelegations;

  const paths = [
    DASHBOARD_ROUTES.ADD_DELEGATE.path,
    `${ENV.ROUTES.USERS}/add`,
    `${ENV.ROUTES.USERS}/:userId/edit`,
    `${ENV.ROUTES.USERS}/:userId/add-product`,
  ];
  const match = paths.some((path) => matchPath(path, location.pathname) !== null);

  if (!party || !products) {
    return <></>;
  }

  return (
    <DashboardShell
      party={party}
      isAddDelegateSectionVisible={isAddDelegateSectionVisible}
      isInvoiceSectionVisible={isInvoiceSectionVisible}
      isHandleDelegationsVisible={isHandleDelegationsVisible}
      isDocumentsSectionVisible={isDocumentsSectionVisible}
      hideSideMenu={Boolean(match)}
      containerSx={{
        backgroundColor: match ? 'background.default' : 'background.paper',
        justifyContent: match ? 'center' : 'flex-start',
      }}
      mainSx={{
        backgroundColor: 'background.default',
        justifyContent: match ? 'center' : 'flex-start',
        minHeight: '100%',
      }}
    >
      <Routes>
        <Route
          path={`${getRelativeRoutePath(ENV.ROUTES.USERS, ENV.ROUTES.OVERVIEW)}/*`}
          element={
            <RemoteRoutingUsers
              party={party}
              products={products}
              activeProducts={activeProducts}
              productsMap={productsMap}
              history={dashboardHistory}
              store={store}
              theme={theme}
              i18n={i18n}
              decorators={decorators}
            />
          }
        />

        <Route
          path={`${getRelativeRoutePath(ENV.ROUTES.PRODUCT_USERS, ENV.ROUTES.OVERVIEW)}/*`}
          element={
            <RemoteRoutingProductUsers
              party={party}
              products={products}
              activeProducts={activeProducts}
              productsMap={productsMap}
              history={dashboardHistory}
              store={store}
              theme={theme}
              i18n={i18n}
              decorators={decorators}
            />
          }
        />

        <Route
          path={`${getRelativeRoutePath(ENV.ROUTES.GROUPS, ENV.ROUTES.OVERVIEW)}/*`}
          element={
            <RemoteRoutingGroups
              party={party}
              products={products}
              activeProducts={activeProducts}
              productsMap={productsMap}
              history={dashboardHistory}
              store={store}
              theme={theme}
              i18n={i18n}
              decorators={decorators}
            />
          }
        />

        <Route
          path={getRelativeRoutePath(DASHBOARD_ROUTES.ADD_DELEGATE.path, ENV.ROUTES.OVERVIEW)}
          element={<AddDelegationPage delegableProducts={delegableProducts} party={party} />}
        />

        <Route
          path={getRelativeRoutePath(DASHBOARD_ROUTES.DELEGATIONS.path, ENV.ROUTES.OVERVIEW)}
          element={<DashboardDelegationsPage party={party} delegableProducts={delegableProducts} />}
        />

        <Route
          path={getRelativeRoutePath(DASHBOARD_ROUTES.TECHPARTNER.path, ENV.ROUTES.OVERVIEW)}
          element={<DashboardHandleDelegatesPage party={party} />}
        />

        <Route
          path={getRelativeRoutePath(DASHBOARD_ROUTES.DOCUMENTS.path, ENV.ROUTES.OVERVIEW)}
          element={
            <DocumentsAccess party={party} isPagoPa={isPagoPa} visibility={documentsVisibility}>
              <DashboardDocuments party={party} products={products} />
            </DocumentsAccess>
          }
        />

        <Route
          path={getRelativeRoutePath(DASHBOARD_ROUTES.DOCUMENTS_DETAIL.path, ENV.ROUTES.OVERVIEW)}
          element={
            <DocumentsAccess party={party} isPagoPa={isPagoPa} visibility={documentsVisibility}>
              <DashboardDocumentsDetail party={party} products={products} />
            </DocumentsAccess>
          }
        />

        {buildRoutes(
          party,
          products,
          activeProducts,
          productsMap,
          decorators,
          DASHBOARD_ROUTES,
          ENV.ROUTES.OVERVIEW
        )}
      </Routes>
    </DashboardShell>
  );
};

export default withSelectedParty(Dashboard);
