// src/pages/dashboard/dashboard.utils.ts
import React from 'react';
import { Route } from 'react-router';
import { Party } from '../../../model/Party';
import { Product, ProductsMap } from '../../../model/Product';
import { RouteConfig, RoutesObject } from '../../../routes';

/**
 * Decorators shape used in the Dashboard
 */
export type DashboardDecoratorsType = {
  withProductRolesMap: (WrappedComponent: React.ComponentType<any>) => React.ComponentType<any>;
  withSelectedProduct: (WrappedComponent: React.ComponentType<any>) => React.ComponentType<any>;
  withSelectedProductRoles: (
    WrappedComponent: React.ComponentType<any>
  ) => React.ComponentType<any>;
};

/**
 * Apply configured decorators in a stable order only when route requests them.
 */
export const reduceDecorators = (
  decorators: DashboardDecoratorsType,
  route: RouteConfig
): ((WrappedComponent: React.ComponentType<any>) => React.ComponentType<any>) =>
  ['withProductRolesMap', 'withSelectedProductRoles', 'withSelectedProduct'].reduce(
    (out, decorator) =>
      (route as any)[decorator]
        ? (WrappedComponent: React.ComponentType<any>) =>
            (decorators as any)[decorator](out(WrappedComponent))
        : out,
    (WrappedComponent: React.ComponentType<any>) => WrappedComponent
  );

export const getRelativeRoutePath = (path: string, basePath?: string): string => {
  if (!basePath) {
    return path;
  }
  if (path === basePath) {
    return '';
  }
  return path.startsWith(`${basePath}/`) ? path.slice(basePath.length + 1) : path;
};

/**
 * Compute top button text for mobile collapsed side menu.
 * - t is react-i18next translation function
 */
export const getButtonText = (pathname: string, t: (key: string) => string): string => {
  const pathMap: Record<string, string> = {
    onboardings: 'overview.sideMenu.institutionManagement.onboardings.title',
    users: 'overview.sideMenu.institutionManagement.referents.title',
    groups: 'overview.sideMenu.institutionManagement.groups.title',
    delegations: 'overview.sideMenu.institutionManagement.delegations.title',
    delegate: 'overview.ptPage.title',
    documents: 'overview.sideMenu.institutionManagement.documents.title',
    search: 'overview.sideMenu.institutionManagement.adminPage.title',
  };

  const key = Object.keys(pathMap).find((key) => pathname.includes(key));
  return key ? t(pathMap[key]) : t('overview.sideMenu.institutionManagement.overview.title');
};

const buildRoute = (
  route: RouteConfig,
  index: number,
  party: Party,
  products: Array<Product>,
  activeProducts: Array<Product>,
  productsMap: ProductsMap,
  decorators: DashboardDecoratorsType,
  basePath?: string
): React.ReactElement | undefined => {
  const { path, exact, component: Component } = route;
  if (!Component) {
    return undefined;
  }

  const WrappedComponent = reduceDecorators(decorators, route)(Component);
  const relativePath = getRelativeRoutePath(path, basePath);
  const isIndexRoute = Boolean(basePath && path === basePath);
  const routeProps = isIndexRoute
    ? { index: true as const }
    : {
        path:
          exact === false && !relativePath.includes('*')
            ? `${relativePath.replace(/\/$/, '')}/*`
            : relativePath,
      };

  return (
    <Route
      key={`${path}-${index}`}
      {...routeProps}
      element={
        <WrappedComponent
          party={party}
          products={products}
          activeProducts={activeProducts}
          productsMap={productsMap}
        />
      }
    />
  );
};

/**
 * Flatten the route config into React Router v7 route elements.
 */
export const buildRoutes = (
  party: Party,
  products: Array<Product>,
  activeProducts: Array<Product>,
  productsMap: ProductsMap,
  decorators: DashboardDecoratorsType,
  rs: RoutesObject,
  basePath?: string
): Array<React.ReactElement> =>
  Object.values(rs).flatMap((route, i) => {
    const routeElement = buildRoute(
      route,
      i,
      party,
      products,
      activeProducts,
      productsMap,
      decorators,
      basePath
    );
    const subRoutes = route.subRoutes
      ? buildRoutes(
          party,
          products,
          activeProducts,
          productsMap,
          decorators,
          route.subRoutes,
          basePath
        )
      : [];
    return [...(routeElement ? [routeElement] : []), ...subRoutes];
  });
